/**
 * Shared content layer for the static blog.
 *
 * Source of truth  : posts/*.md  (YAML-ish frontmatter + Markdown body)
 * Generated files  : posts/posts.json, posts/fallback.js, sitemap.xml, rss.xml,
 *                    posts/<slug>/index.html
 *
 * Everything that used to be duplicated by hand (manifest, hardcoded fallback
 * arrays, sitemap, RSS) is derived here so a published post can never drift.
 */
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = process.cwd();
export const POSTS_DIR = path.join(ROOT, 'posts');
export const CONFIG_PATH = path.join(ROOT, 'site.config.json');

export const REQUIRED_FIELDS = ['title', 'slug', 'date', 'description', 'category'];
export const DEFAULT_AUTHOR = 'Yash Prajapati';

/* ------------------------------------------------------------------ config */

export function loadConfig() {
  const raw = fs.readFileSync(CONFIG_PATH, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

export function siteUrl(config, relativePath = '') {
  const base = config.baseUrl.replace(/\/+$/, '');
  const rel = String(relativePath).replace(/^\/+/, '');
  return rel ? `${base}/${rel}` : `${base}/`;
}

/* --------------------------------------------------------------- frontmatter */

/**
 * Parses a small, predictable subset of YAML: quoted strings, bare scalars,
 * inline arrays. The blog never needs anchors, nesting or multi-line blocks,
 * so a full YAML dependency would be overkill.
 */
export function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) return { data: {}, content: text.replace(/^\uFEFF/, '').trim() };

  const data = {};
  for (const rawLine of match[1].split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const colon = line.indexOf(':');
    if (colon === -1) continue;

    const key = line.slice(0, colon).trim();
    let value = line.slice(colon + 1).trim();
    if (!key) continue;

    if (value.startsWith('[') && value.endsWith(']')) {
      data[key] = splitArray(value.slice(1, -1));
    } else {
      data[key] = unquote(value);
    }
  }

  return { data, content: match[2].replace(/^\s*\n/, '').trim() };
}

function splitArray(inner) {
  const out = [];
  let current = '';
  let quote = null;

  for (const ch of inner) {
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ',') {
      if (current.trim()) out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

function unquote(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).replace(/\\"/g, '"');
  }
  return v;
}

export function stringifyFrontmatter(data) {
  const order = [
    'title', 'slug', 'date', 'author', 'readingTime', 'featuredImage',
    'description', 'tags', 'category',
  ];
  const keys = [...order.filter((k) => k in data), ...Object.keys(data).filter((k) => !order.includes(k))];

  const lines = keys.map((key) => {
    const value = data[key];
    if (Array.isArray(value)) {
      return `${key}: [${value.map((v) => JSON.stringify(String(v))).join(', ')}]`;
    }
    return `${key}: ${JSON.stringify(String(value ?? ''))}`;
  });

  return `---\n${lines.join('\n')}\n---\n\n`;
}

/* ---------------------------------------------------------------- utilities */

export function slugify(text) {
  return String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function wordCount(markdown) {
  const plain = String(markdown)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|-]/g, ' ');
  return (plain.match(/\b[\w’'-]+\b/g) || []).length;
}

export function readingTime(markdown, wordsPerMinute = 200) {
  const minutes = Math.max(1, Math.ceil(wordCount(markdown) / wordsPerMinute));
  return `${minutes} min read`;
}

export function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function formatDate(value) {
  if (!isValidDate(value)) return String(value || '');
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
}

export function toRfc822(value) {
  if (!isValidDate(value)) return new Date().toUTCString();
  return new Date(`${value}T00:00:00Z`).toUTCString();
}

/* -------------------------------------------------------------------- posts */

export function listPostFiles() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => path.join(POSTS_DIR, entry.name))
    .sort();
}

export function readPost(file) {
  const text = fs.readFileSync(file, 'utf8');
  const { data, content } = parseFrontmatter(text);
  return { file, fileName: path.basename(file), data, content };
}

export function loadPosts(config) {
  const wpm = config?.blog?.wordsPerMinute ?? 200;
  return listPostFiles().map((file) => {
    const post = readPost(file);
    const data = post.data;
    return {
      ...post,
      slug: data.slug || slugify(data.title || post.fileName.replace(/\.md$/, '')),
      wordCount: wordCount(post.content),
      computedReadingTime: readingTime(post.content, wpm),
    };
  });
}

export function sortPosts(posts) {
  return [...posts].sort((a, b) => {
    const byDate = String(b.data.date || '').localeCompare(String(a.data.date || ''));
    if (byDate !== 0) return byDate;
    return String(a.data.title || '').localeCompare(String(b.data.title || ''));
  });
}

export function postUrl(post) {
  return `posts/${post.slug}/`;
}

export function toManifestEntry(post, config) {
  const { data } = post;
  return {
    title: data.title,
    slug: post.slug,
    date: data.date,
    author: data.author || config?.author?.name || DEFAULT_AUTHOR,
    readingTime: data.readingTime || post.computedReadingTime,
    featuredImage: data.featuredImage || config?.defaultImage || 'images/tech-blog.png',
    description: data.description,
    tags: Array.isArray(data.tags) ? data.tags : [],
    category: data.category,
    url: postUrl(post),
    wordCount: post.wordCount,
  };
}

export function buildManifest(posts, config) {
  return sortPosts(posts).map((post) => toManifestEntry(post, config));
}

/* -------------------------------------------------------------- generators */

export function generateManifest(posts, config) {
  return `${JSON.stringify(buildManifest(posts, config), null, 2)}\n`;
}

/**
 * The dynamic pages fall back to this file when `fetch` is unavailable
 * (e.g. opening index.html over file://). It is generated, never hand-edited.
 */
export function generateFallback(posts, config) {
  const json = JSON.stringify(buildManifest(posts, config), null, 2);
  return `/* AUTO-GENERATED by tools/build.mjs — do not edit. */\nwindow.__POSTS_FALLBACK__ = ${json};\n`;
}

export function generateSitemap(posts, config) {
  const entries = [
    { loc: siteUrl(config), lastmod: latestDate(posts, config), changefreq: 'monthly', priority: '1.0' },
    { loc: siteUrl(config, 'blog.html'), lastmod: latestDate(posts, config), changefreq: 'weekly', priority: '0.9' },
    ...sortPosts(posts).map((post) => ({
      loc: siteUrl(config, postUrl(post)),
      lastmod: post.data.date,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ];

  const body = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

function latestDate(posts, config) {
  const dates = posts.map((p) => p.data.date).filter(isValidDate).sort();
  return dates.length ? dates[dates.length - 1] : new Date().toISOString().slice(0, 10);
}

export function generateRss(posts, config) {
  const items = sortPosts(posts)
    .map((post) => {
      const entry = toManifestEntry(post, config);
      const link = siteUrl(config, postUrl(post));
      return `  <item>
    <title>${escapeXml(entry.title)}</title>
    <link>${escapeXml(link)}</link>
    <description>${escapeXml(entry.description)}</description>
    <author>${escapeXml(config.author.email)} (${escapeXml(entry.author)})</author>
    <guid isPermaLink="true">${escapeXml(link)}</guid>
    <pubDate>${toRfc822(entry.date)}</pubDate>
    <category>${escapeXml(entry.category)}</category>
  </item>`;
    })
    .join('\n\n');

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${escapeXml(config.siteName)} - Technical Blog &amp; Insights</title>
  <link>${escapeXml(siteUrl(config, 'blog.html'))}</link>
  <description>${escapeXml(config.siteDescription)}</description>
  <language>en-us</language>
  <atom:link href="${escapeXml(siteUrl(config, 'rss.xml'))}" rel="self" type="application/rss+xml" />

${items}

</channel>
</rss>
`;
}

/* ------------------------------------------------------------------ write */

export function writeIfChanged(file, content) {
  const absolute = path.resolve(ROOT, file);
  const existing = fs.existsSync(absolute) ? fs.readFileSync(absolute, 'utf8') : null;
  if (existing === content) return false;
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content, 'utf8');
  return true;
}

export function relativeFromRoot(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}
