#!/usr/bin/env node
/**
 * Publishes a blog post from a GitHub Issue created with
 * .github/ISSUE_TEMPLATE/new-post.yml.
 *
 * Flow: parse the issue form -> download pasted images into images/posts/ ->
 * write posts/<slug>.md -> regenerate every derived artifact -> report.
 *
 * The workflow commits and pushes; GitHub Pages then redeploys automatically.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import {
  ROOT, loadConfig, slugify, readingTime, isValidDate, writeIfChanged,
  stringifyFrontmatter, DEFAULT_AUTHOR,
} from './lib/posts.mjs';

/** Labels in the issue form. tools/validate.mjs asserts these stay in sync. */
export const LABELS = {
  summary: 'Summary',
  category: 'Category',
  tags: 'Tags',
  slug: 'Slug',
  hero: 'Hero image',
  reading: 'Reading time',
  content: 'Content',
};

const NO_RESPONSE = '_No response_';

function fail(message) {
  console.error(`::error::${message}`);
  console.error(message);
  process.exit(1);
}

/* ------------------------------------------------------------------ parsing */

/**
 * Issue forms render each field as `### Label` followed by the value. The
 * Content field is last, so everything after its heading is body text -
 * that keeps `###` headings inside the article from breaking the parse.
 */
export function parseIssueBody(body) {
  const text = String(body || '').replace(/\r\n/g, '\n');
  const contentHeading = `\n### ${LABELS.content}\n`;

  let metaPart = text;
  let content = '';
  const contentIndex = text.indexOf(contentHeading);

  if (contentIndex !== -1) {
    metaPart = text.slice(0, contentIndex);
    content = text.slice(contentIndex + contentHeading.length).trim();
  } else if (text.startsWith(`### ${LABELS.content}\n`)) {
    content = text.slice(`### ${LABELS.content}\n`.length).trim();
    metaPart = '';
  }

  if (content === NO_RESPONSE) content = '';

  const fields = {};
  const labelPattern = /^### (.+)$/gm;
  const matches = [...metaPart.matchAll(labelPattern)];

  matches.forEach((match, index) => {
    const label = match[1].trim();
    const start = match.index + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index : metaPart.length;
    const value = metaPart.slice(start, end).trim();
    fields[label] = value === NO_RESPONSE ? '' : value;
  });

  return {
    summary: fields[LABELS.summary] || '',
    category: fields[LABELS.category] || '',
    tags: fields[LABELS.tags] || '',
    slug: fields[LABELS.slug] || '',
    hero: fields[LABELS.hero] || '',
    reading: fields[LABELS.reading] || '',
    content,
  };
}

export function parseTags(value) {
  return String(value || '')
    .split(',')
    .map((tag) => tag.trim().replace(/^#/, ''))
    .filter(Boolean);
}

/* ------------------------------------------------------------------- images */

const IMAGE_HOSTS = [
  'github.com/user-attachments/',
  'private-user-images.githubusercontent.com/',
  'user-images.githubusercontent.com/',
];

function sniffExtension(buffer, contentType) {
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buffer.subarray(0, 4).toString() === 'GIF8') return 'gif';
  if (buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (String(contentType || '').includes('svg')) return 'svg';

  const fromType = String(contentType || '').split('/')[1];
  return fromType && /^[a-z0-9]+$/.test(fromType) ? fromType : 'png';
}

async function downloadImage(url, slug, ordinal) {
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > 10 * 1024 * 1024) throw new Error('image larger than 10 MB');

  const ext = sniffExtension(buffer, response.headers.get('content-type'));
  const fileName = `${slug}-${ordinal}.${ext}`;
  const relative = `images/posts/${fileName}`;

  fs.mkdirSync(path.join(ROOT, 'images/posts'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, relative), buffer);
  return relative;
}

function isRehostable(url) {
  return IMAGE_HOSTS.some((host) => url.includes(host));
}

async function rehostImages({ content, hero, slug, log }) {
  const replacements = new Map();
  let ordinal = 0;

  for (const match of content.matchAll(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g)) {
    const [full, alt, url] = match;
    if (!isRehostable(url)) continue;

    try {
      const relative = await downloadImage(url, slug, ++ordinal);
      replacements.set(url, relative);
      log(`rehosted inline image -> ${relative}`);
    } catch (error) {
      log(`warning: kept remote image ${url} (${error.message})`);
    }
  }

  let newContent = content;
  for (const [remote, local] of replacements) {
    newContent = newContent.split(remote).join(local);
  }

  let newHero = hero;
  if (hero && isRehostable(hero)) {
    try {
      newHero = await downloadImage(hero, slug, ++ordinal);
      log(`rehosted hero image -> ${newHero}`);
    } catch (error) {
      log(`warning: kept remote hero image (${error.message})`);
    }
  }

  return { content: newContent, hero: newHero };
}

/* --------------------------------------------------------------------- main */

async function main() {
  const config = loadConfig();

  const issueBody = process.env.ISSUE_BODY || '';
  const issueTitle = (process.env.ISSUE_TITLE || '').trim();
  const issueNumber = process.env.ISSUE_NUMBER || '0';
  const issueCreatedAt = process.env.ISSUE_CREATED_AT || new Date().toISOString();

  const log = (message) => console.log(`[publish] ${message}`);

  if (!issueTitle) fail('The issue has no title. Use the article title as the issue title.');
  if (/^post title goes here$/i.test(issueTitle)) {
    fail('The issue title is still the template placeholder. Put the real article title in the issue title.');
  }
  if (!issueBody.trim()) fail('The issue body is empty. Create the issue from the "Publish a Blog Post" template.');

  const fields = parseIssueBody(issueBody);

  if (!fields.content) {
    fail(`No article body found. The form field "### ${LABELS.content}" is required.`);
  }
  if (!fields.summary) fail(`The "${LABELS.summary}" field is required.`);
  if (!fields.category) fail(`The "${LABELS.category}" field is required.`);

  const tags = parseTags(fields.tags);
  if (!tags.length) fail(`The "${LABELS.tags}" field is required (comma separated).`);

  const title = issueTitle.replace(/^\[post\]\s*/i, '').trim();
  const slug = slugify(fields.slug || title);
  if (!slug) fail('Could not derive a URL slug. Provide one in the Slug field.');

  const target = path.join(ROOT, 'posts', `${slug}.md`);
  if (fs.existsSync(target)) {
    fail(
      `posts/${slug}.md already exists. Choose a different Slug, or delete/rename the existing post first. ` +
      `Nothing was published.`,
    );
  }

  const date = isValidDate(String(issueCreatedAt).slice(0, 10))
    ? String(issueCreatedAt).slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const { content, hero } = await rehostImages({
    content: fields.content,
    hero: fields.hero,
    slug,
    log,
  });

  const frontmatter = {
    title,
    slug,
    date,
    author: config.author?.name || DEFAULT_AUTHOR,
    readingTime: fields.reading || readingTime(content, config.blog?.wordsPerMinute ?? 200),
    featuredImage: hero || config.defaultImage || 'images/tech-blog.png',
    description: fields.summary,
    tags,
    category: fields.category,
  };

  writeIfChanged(path.relative(ROOT, target), `${stringifyFrontmatter(frontmatter)}${content.trim()}\n`);
  log(`wrote posts/${slug}.md`);

  const build = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build.mjs')], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (build.status !== 0) fail('Generated artifacts failed to build; post was not published.');

  const url = `${config.baseUrl.replace(/\/+$/, '')}/posts/${slug}/`;

  writeOutput('slug', slug);
  writeOutput('url', url);
  writeOutput('issue', String(issueNumber));

  console.log(`::notice::Published ${url}`);
  log(`done: ${url}`);
}

function writeOutput(key, value) {
  const file = process.env.GITHUB_OUTPUT;
  if (!file) return;
  fs.appendFileSync(file, `${key}=${value}\n`);
}

const invokedDirectly = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((error) => fail(error.stack || error.message));
}
