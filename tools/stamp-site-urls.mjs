#!/usr/bin/env node
/**
 * Rewrites the site's absolute base URL everywhere and regenerates artifacts.
 *
 * Use this after moving the repository to a GitHub organization (or after
 * renaming it to <org>.github.io):
 *
 *   node tools/stamp-site-urls.mjs --base-url https://myorg.github.io/ --owner myorg --repo myorg.github.io
 *
 * Any file containing the old base URL is updated, so canonical links, Open
 * Graph tags, JSON-LD, the contact-form redirect and the feeds all follow.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { ROOT, CONFIG_PATH, loadConfig } from './lib/posts.mjs';

const TEXT_EXTENSIONS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.md', '.yml', '.yaml']);
const SKIP_DIRS = new Set(['node_modules', '.git']);

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const [key, inline] = arg.slice(2).split('=');
    args[key] = inline !== undefined ? inline : argv[++i];
  }
  return args;
}

function normalizeBase(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    console.error(`✖ Invalid base URL: ${value}`);
    process.exit(1);
  }
  if (url.protocol !== 'https:') {
    console.error('✖ The base URL must use https://');
    process.exit(1);
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}/`;
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), files);
    } else if (TEXT_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

const args = parseArgs(process.argv.slice(2));
if (!args['base-url']) {
  console.error('Usage: node tools/stamp-site-urls.mjs --base-url https://<org>.github.io/ [--owner <org>] [--repo <name>]');
  process.exit(1);
}

const config = loadConfig();
const oldBase = normalizeBase(config.baseUrl);
const newBase = normalizeBase(args['base-url']);

if (oldBase === newBase && !args.owner && !args.repo) {
  console.log('✔ Base URL is already up to date.');
  process.exit(0);
}

const oldPrefix = oldBase.replace(/\/$/, '');
const newPrefix = newBase.replace(/\/$/, '');

let touched = 0;
for (const file of walk(ROOT)) {
  if (path.resolve(file) === path.resolve(CONFIG_PATH)) continue;

  const original = fs.readFileSync(file, 'utf8');
  if (!original.includes(oldPrefix)) continue;

  const updated = original.split(oldPrefix).join(newPrefix);
  if (updated !== original) {
    fs.writeFileSync(file, updated, 'utf8');
    touched++;
  }
}

config.baseUrl = newBase;
if (args.owner) config.repo.owner = args.owner;
if (args.repo) config.repo.name = args.repo;
fs.writeFileSync(CONFIG_PATH, `${JSON.stringify(config, null, 2)}\n`, 'utf8');

console.log(`✔ ${oldPrefix} -> ${newPrefix} (${touched} file(s) rewritten)`);

const build = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build.mjs')], {
  cwd: ROOT,
  stdio: 'inherit',
});

if (build.status !== 0) process.exit(build.status ?? 1);

console.log('✔ Canonical URLs, feeds and generated pages are up to date.');
