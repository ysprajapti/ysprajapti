#!/usr/bin/env node
/**
 * Repository checks that run in CI (and locally via `npm run validate`):
 *  - generated artifacts are current
 *  - post metadata is consistent and assets exist
 *  - local links in the HTML shells resolve
 *  - the issue form still matches the publisher's parser contract
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { ROOT, loadConfig, loadPosts, buildManifest } from './lib/posts.mjs';
import { LABELS } from './publish-from-issue.mjs';

const errors = [];
const notes = [];

/* ------------------------------------------------------- 1. artifacts fresh */

const build = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build.mjs'), '--check'], {
  cwd: ROOT,
  encoding: 'utf8',
});

if (build.status !== 0) {
  errors.push('Generated artifacts are stale. Run: npm run build');
  if (build.stderr) notes.push(build.stderr.trim());
}

/* ------------------------------------------------------- 2. post integrity */

const config = loadConfig();
const posts = loadPosts(config);
const manifest = buildManifest(posts, config);

if (!manifest.length) errors.push('No posts found in posts/*.md');

for (const post of manifest) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) {
    errors.push(`Invalid slug: ${post.slug}`);
  }
  if (!fs.existsSync(path.join(ROOT, post.featuredImage))) {
    errors.push(`${post.slug}: featuredImage not found: ${post.featuredImage}`);
  }
  if (!Array.isArray(post.tags) || post.tags.length === 0) {
    errors.push(`${post.slug}: at least one tag is required`);
  }

  const pagePath = path.join(ROOT, 'posts', post.slug, 'index.html');
  if (!fs.existsSync(pagePath)) {
    errors.push(`${post.slug}: generated page posts/${post.slug}/index.html is missing`);
    continue;
  }

  const html = fs.readFileSync(pagePath, 'utf8');
  const dir = path.dirname(pagePath);

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = match[1];
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(target)) continue;

    const [clean] = target.split(/[?#]/);
    if (!clean) continue;

    if (!fs.existsSync(path.resolve(dir, clean))) {
      errors.push(`posts/${post.slug}/: broken local reference "${target}"`);
    }
  }

  if (!html.includes(`<link rel="canonical" href="${config.baseUrl.replace(/\/+$/, '')}/posts/${post.slug}/">`)) {
    errors.push(`posts/${post.slug}/: canonical URL is missing or does not match site.config.json`);
  }
}

/* ------------------------------------------------------------ 3. html links */

const PAGES = ['index.html', 'blog.html', 'post.html', '404.html'];

for (const page of PAGES) {
  const file = path.join(ROOT, page);
  if (!fs.existsSync(file)) continue;

  const html = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = match[1];

    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(target)) continue;

    const [clean] = target.split(/[?#]/);
    if (!clean) continue;

    if (!fs.existsSync(path.resolve(dir, clean))) {
      errors.push(`${page}: broken local reference "${target}"`);
    }
  }
}

/* ------------------------------------------------- 4. template/publisher sync */

const templatePath = path.join(ROOT, '.github', 'ISSUE_TEMPLATE', 'new-post.yml');
if (!fs.existsSync(templatePath)) {
  errors.push('.github/ISSUE_TEMPLATE/new-post.yml is missing');
} else {
  const template = fs.readFileSync(templatePath, 'utf8');
  const labels = [...template.matchAll(/^\s*label:\s*(.+)$/gm)].map((m) => m[1].trim());

  for (const expected of Object.values(LABELS)) {
    if (!labels.includes(expected)) {
      errors.push(`Issue template label "${expected}" is missing (the publisher parses it).`);
    }
  }

  if (labels[labels.length - 1] !== LABELS.content) {
    errors.push(`"${LABELS.content}" must be the LAST field in the issue template.`);
  }

  if (!/render: markdown/.test(template)) {
    errors.push('Content field should use "render: markdown" so the issue previews the article.');
  }
}

/* ------------------------------------------------------- 5. build regions */

const shell = fs.readFileSync(path.join(ROOT, 'post.html'), 'utf8');
for (const region of ['head', 'tags', 'title', 'author', 'date', 'reading', 'hero', 'toc', 'body', 'prev', 'next', 'related']) {
  if (!shell.includes(`<!-- build:${region} -->`) || !shell.includes(`<!-- /build:${region} -->`)) {
    errors.push(`post.html: missing build:${region} region`);
  }
}

/* ---------------------------------------------------------------- reporting */

notes.forEach((note) => console.log(note));

if (errors.length) {
  console.error(`\nâœ– ${errors.length} check(s) failed:`);
  for (const error of errors) console.error(`  - ${error}`);
  console.error('');
  process.exit(1);
}

console.log(`âœ” All checks passed (${posts.length} posts, ${PAGES.length} pages).`);
