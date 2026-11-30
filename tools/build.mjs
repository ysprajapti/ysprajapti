#!/usr/bin/env node
/**
 * Generates every derived artifact from posts/*.md:
 *   posts/posts.json, posts/fallback.js, posts/<slug>/index.html,
 *   sitemap.xml, rss.xml, robots.txt
 *
 *   node tools/build.mjs           # write files
 *   node tools/build.mjs --check   # fail if anything is stale (CI)
 */
import fs from 'node:fs';
import path from 'node:path';

import {
  ROOT, POSTS_DIR, loadConfig, loadPosts, sortPosts, slugify, isValidDate,
  buildManifest, generateManifest, generateFallback, generateSitemap,
  generateRss, writeIfChanged, siteUrl, postUrl, relativeFromRoot,
} from './lib/posts.mjs';
import { renderPostPage, loadPostTemplate } from './lib/render.mjs';

const checkOnly = process.argv.includes('--check');
const config = loadConfig();
const posts = loadPosts(config);

const errors = [];
const warnings = [];
const seen = new Map();

for (const post of posts) {
  const { data, fileName } = post;
  const where = `posts/${fileName}`;

  for (const field of ['title', 'slug', 'date', 'description', 'category']) {
    if (!String(data[field] ?? '').trim()) errors.push(`${where}: missing required field "${field}"`);
  }

  if (data.slug && data.slug !== slugify(data.slug)) {
    errors.push(`${where}: slug "${data.slug}" is not URL-safe (expected "${slugify(data.slug)}")`);
  }
  if (data.slug && fileName.replace(/\.md$/, '') !== data.slug) {
    errors.push(`${where}: file name must match slug "${data.slug}.md"`);
  }
  if (data.date && !isValidDate(data.date)) {
    errors.push(`${where}: date "${data.date}" must be YYYY-MM-DD`);
  }
  if (data.date && data.date > new Date().toISOString().slice(0, 10)) {
    warnings.push(`${where}: date "${data.date}" is in the future`);
  }
  if (post.content.trim().length < 40) {
    errors.push(`${where}: body is too short to be an article`);
  }
  if (data.tags && !Array.isArray(data.tags)) {
    errors.push(`${where}: tags must be an inline array, e.g. [".NET", "C#"]`);
  }
  if (data.tags && data.tags.length > 12) {
    warnings.push(`${where}: ${data.tags.length} tags is a lot; 3-6 works best`);
  }
  if (data.description && data.description.length > 320) {
    warnings.push(`${where}: description is ${data.description.length} chars (search snippets truncate ~160)`);
  }

  const image = data.featuredImage;
  if (image && !/^https?:\/\//i.test(image) && !fs.existsSync(path.join(ROOT, image))) {
    errors.push(`${where}: featuredImage "${image}" does not exist in the repository`);
  }

  if (seen.has(post.slug)) {
    errors.push(`${where}: duplicate slug "${post.slug}" (also used by ${seen.get(post.slug)})`);
  }
  seen.set(post.slug, where);
}

if (errors.length) {
  console.error(`\n✖ Content validation failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  console.error('');
  process.exit(1);
}

/* ------------------------------------------------------------------ outputs */

const outputs = new Map();
const manifest = buildManifest(posts, config);
const template = loadPostTemplate(ROOT);

outputs.set('posts/posts.json', generateManifest(posts, config));
outputs.set('posts/fallback.js', generateFallback(posts, config));
outputs.set('sitemap.xml', generateSitemap(posts, config));
outputs.set('rss.xml', generateRss(posts, config));
outputs.set(
  'robots.txt',
  `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl(config, 'sitemap.xml')}\n`,
);

const generatedPages = [];
for (const post of sortPosts(posts)) {
  const { html } = renderPostPage({ post, manifest, config, template });
  const file = `posts/${post.slug}/index.html`;
  outputs.set(file, html);
  generatedPages.push(post.slug);
}

/* Remove pages for posts that were deleted or renamed. */
const registryPath = path.join(POSTS_DIR, '.generated.json');
if (fs.existsSync(registryPath)) {
  try {
    const previous = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
    for (const slug of previous.pages || []) {
      if (!generatedPages.includes(slug)) {
        const stale = path.join(POSTS_DIR, slug, 'index.html');
        if (fs.existsSync(stale)) {
          if (checkOnly) {
            console.error(`stale generated page: ${relativeFromRoot(stale)}`);
            process.exitCode = 1;
          } else {
            fs.rmSync(stale, { force: true });
            const dir = path.dirname(stale);
            if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
            console.log(`removed stale page posts/${slug}/index.html`);
          }
        }
      }
    }
  } catch (error) {
    warnings.push(`could not read posts/.generated.json: ${error.message}`);
  }
}

outputs.set(
  'posts/.generated.json',
  `${JSON.stringify({ pages: generatedPages.slice().sort() }, null, 2)}\n`,
);

/* -------------------------------------------------------------------- write */

const changed = [];
for (const [file, content] of outputs) {
  if (checkOnly) {
    const absolute = path.join(ROOT, file);
    const existing = fs.existsSync(absolute) ? fs.readFileSync(absolute, 'utf8') : null;
    if (existing !== content) {
      changed.push(file);
      console.error(`out of date: ${file}`);
    }
  } else if (writeIfChanged(file, content)) {
    changed.push(file);
  }
}

for (const warning of warnings) console.warn(`  ! ${warning}`);

if (checkOnly) {
  if (changed.length) {
    console.error(`\n✖ ${changed.length} generated file(s) are stale. Run: npm run build\n`);
    process.exit(1);
  }
  console.log(`✔ Generated artifacts are up to date (${posts.length} posts).`);
} else if (changed.length) {
  console.log(`✔ Built ${posts.length} post(s); updated ${changed.length} file(s):`);
  for (const file of changed) console.log(`  - ${file}`);
} else {
  console.log(`✔ Everything already up to date (${posts.length} posts).`);
}

console.log(`  live posts: ${sortPosts(posts).map((p) => `${postUrl(p)}`).join(', ') || '(none)'}`);
