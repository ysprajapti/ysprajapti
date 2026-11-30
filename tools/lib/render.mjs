/**
 * Markdown -> static post page renderer.
 *
 * The static page reuses post.html as its layout template so there is exactly
 * one article layout to maintain. `<!-- build:name -->` regions are replaced
 * with generated markup; everything else (nav, sidebar, footer) is untouched.
 */
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';

import {
  escapeHtml, siteUrl, postUrl, sortPosts, slugify, formatDate,
} from './posts.mjs';

marked.use({ gfm: true, breaks: true });

export function renderMarkdown(markdown) {
  return marked.parse(markdown);
}

/* ----------------------------------------------------------------- headings */

export function decorateHeadings(html) {
  const toc = [];
  const used = new Map();

  const out = html.replace(
    /<h([1-3])([^>]*)>([\s\S]*?)<\/h\1>/g,
    (_match, level, attrs, inner) => {
      const text = inner
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .trim();
      let id = slugify(text) || `section-${toc.length + 1}`;
      const seen = used.get(id) || 0;
      used.set(id, seen + 1);
      if (seen > 0) id = `${id}-${seen + 1}`;

      const cleanAttrs = attrs.replace(/\s*id="[^"]*"/g, '');
      toc.push({ level, id, text });
      return `<h${level}${cleanAttrs} id="${id}">${inner}</h${level}>`;
    },
  );

  return { html: out, toc };
}

export function renderToc(toc) {
  if (!toc.length) return '';
  const items = toc
    .map(
      (heading) =>
        `                            <li class="toc-item toc-h${heading.level}"><a href="#${heading.id}">${escapeHtml(heading.text)}</a></li>`,
    )
    .join('\n');

  return `                    <div class="toc-card" id="toc-container">
                        <h3><i class="fas fa-list-ol" aria-hidden="true"></i> Table of Contents</h3>
                        <ul id="toc-list" class="toc-list">
${items}
                        </ul>
                    </div>`;
}

/* -------------------------------------------------------------------- utils */

export function replaceRegion(html, name, replacement) {
  const re = new RegExp(`<!-- build:${name} -->[\\s\\S]*?<!-- /build:${name} -->`);
  if (!re.test(html)) throw new Error(`post.html is missing the build:${name} region`);
  return html.replace(re, replacement.trim());
}

export function prefixRelativePaths(html, prefix) {
  // Only real navigation/asset attributes. `content="..."` is meta data
  // (viewport, descriptions) and must never be rewritten.
  return html.replace(/(\s(?:src|href)=")([^"]+)(")/g, (match, open, url, close) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(url) || url.startsWith('../')) {
      return match;
    }
    return `${open}${prefix}${url}${close}`;
  });
}

function absoluteAsset(config, asset) {
  if (!asset) return siteUrl(config, config.defaultImage);
  if (/^https?:\/\//i.test(asset)) return asset;
  return siteUrl(config, asset.replace(/^\.?\//, ''));
}

/* ------------------------------------------------------------------ related */

function pickRelated(current, manifest) {
  return manifest
    .filter((post) => post.slug !== current.slug)
    .map((post) => {
      const sharedTags = (post.tags || []).filter((tag) => (current.tags || []).includes(tag)).length;
      const sameCategory = post.category && post.category === current.category ? 1 : 0;
      return { post, score: sharedTags * 2 + sameCategory };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || String(b.post.date).localeCompare(String(a.post.date)))
    .slice(0, 3)
    .map((entry) => entry.post);
}

function relatedMarkup(related, prefix = '../../') {
  if (!related.length) return '';

  const cards = related
    .map(
      (post) => `                            <div class="project-card blog-card fade-in visible">
                                <div class="blog-card-image-wrapper">
                                    <img src="${prefix}${escapeHtml(post.featuredImage)}" alt="${escapeHtml(post.title)}" class="blog-card-image">
                                </div>
                                <div class="blog-card-body">
                                    <div class="blog-card-meta">
                                        <span><i class="far fa-calendar-alt" aria-hidden="true"></i> ${escapeHtml(formatDate(post.date))}</span>
                                    </div>
                                    <h4 class="blog-card-title">
                                        <a href="${prefix}${escapeHtml(post.url)}">${escapeHtml(post.title)}</a>
                                    </h4>
                                </div>
                            </div>`,
    )
    .join('\n');

  return `                <section class="related-posts-section" id="related-posts-section">
                    <h3 class="related-section-title"><i class="fas fa-layer-group" aria-hidden="true"></i> Related Articles</h3>
                    <div class="projects-grid" id="related-posts">
${cards}
                    </div>
                </section>`;
}

function navMarkup(post, direction, prefix = '../../') {
  if (!post) return '<div class="nav-btn-wrapper"></div>';

  const isPrev = direction === 'prev';
  return `<div class="nav-btn-wrapper">
                        <a href="${prefix}${escapeHtml(post.url)}" class="nav-card ${isPrev ? 'prev-card' : 'next-card'}">
                            <span class="nav-label">${isPrev
    ? '<i class="fas fa-arrow-left" aria-hidden="true"></i> Previous Article'
    : 'Next Article <i class="fas fa-arrow-right" aria-hidden="true"></i>'}</span>
                            <span class="nav-title">${escapeHtml(post.title)}</span>
                        </a>
                    </div>`;
}

/* --------------------------------------------------------------------- head */

function renderHead({ post, entry, config }) {
  const canonical = siteUrl(config, postUrl(post));
  const image = absoluteAsset(config, entry.featuredImage);
  const title = `${entry.title} | ${config.siteName}`;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: entry.title,
    description: entry.description,
    image,
    datePublished: entry.date,
    dateModified: entry.date,
    author: { '@type': 'Person', name: entry.author },
    publisher: { '@type': 'Person', name: config.author.name },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    keywords: (entry.tags || []).join(', '),
    articleSection: entry.category,
  };

  return `<title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(entry.description)}">
    <meta name="author" content="${escapeHtml(entry.author)}">
    <meta name="keywords" content="${escapeHtml((entry.tags || []).join(', '))}">
    <link rel="canonical" href="${escapeHtml(canonical)}">
    <link rel="alternate" type="application/rss+xml" title="${escapeHtml(config.siteName)} Technical Blog" href="${escapeHtml(siteUrl(config, 'rss.xml'))}">

    <meta property="og:type" content="article">
    <meta property="og:url" content="${escapeHtml(canonical)}">
    <meta property="og:title" content="${escapeHtml(entry.title)}">
    <meta property="og:description" content="${escapeHtml(entry.description)}">
    <meta property="og:image" content="${escapeHtml(image)}">
    <meta property="article:published_time" content="${escapeHtml(entry.date)}">
    <meta property="article:section" content="${escapeHtml(entry.category)}">

    <meta property="twitter:card" content="summary_large_image">
    <meta property="twitter:url" content="${escapeHtml(canonical)}">
    <meta property="twitter:title" content="${escapeHtml(entry.title)}">
    <meta property="twitter:description" content="${escapeHtml(entry.description)}">
    <meta property="twitter:image" content="${escapeHtml(image)}">

    <script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}

/* --------------------------------------------------------------------- page */

export function renderPostPage({ post, manifest, config, template }) {
  const entry = manifest.find((item) => item.slug === post.slug);
  if (!entry) throw new Error(`Manifest entry missing for ${post.slug}`);

  const rendered = renderMarkdown(post.content);
  const { html: bodyHtml, toc } = decorateHeadings(rendered);

  const sorted = sortPosts(
    manifest.map((item) => ({ slug: item.slug, data: { date: item.date, title: item.title } })),
  );
  const index = sorted.findIndex((item) => item.slug === post.slug);
  const older = index >= 0 ? manifest.find((item) => item.slug === sorted[index + 1]?.slug) : null;
  const newer = index > 0 ? manifest.find((item) => item.slug === sorted[index - 1]?.slug) : null;
  const related = pickRelated(entry, manifest);

  let html = template;

  html = replaceRegion(html, 'head', renderHead({ post, entry, config }));
  html = replaceRegion(
    html,
    'tags',
    `<div class="post-meta-badges" id="post-tags">
                ${(entry.tags || [])
    .map((tag) => `<a href="../../blog.html?tag=${encodeURIComponent(tag)}" class="post-tag-badge">${escapeHtml(tag)}</a>`)
    .join('\n                ')}
            </div>`,
  );
  html = replaceRegion(html, 'title', `<h1 id="post-title" class="post-header-title">${escapeHtml(entry.title)}</h1>`);
  html = replaceRegion(html, 'author', `<span id="post-author" class="author-name">${escapeHtml(entry.author)}</span>`);
  html = replaceRegion(html, 'date', `<span id="post-date">${escapeHtml(formatDate(entry.date))}</span>`);
  html = replaceRegion(html, 'reading', `<span id="post-reading-time">${escapeHtml(entry.readingTime)}</span>`);
  html = replaceRegion(
    html,
    'hero',
    `<img id="post-hero-image" src="../../${escapeHtml(entry.featuredImage)}" alt="${escapeHtml(entry.title)}" class="post-hero-img">`,
  );
  html = replaceRegion(html, 'toc', renderToc(toc));
  html = replaceRegion(
    html,
    'body',
    `<div id="post-body" class="markdown-body">
${bodyHtml}
                </div>`,
  );
  html = replaceRegion(html, 'prev', navMarkup(older, 'prev'));
  html = replaceRegion(html, 'next', navMarkup(newer, 'next'));
  html = replaceRegion(html, 'related', relatedMarkup(related));

  html = html.replace('<body>', '<body data-prerendered="true">');
  html = prefixRelativePaths(html, '../../');
  html = html.replace(
    '</body>',
    `    <script>
        window.__POST__ = ${JSON.stringify({
    slug: entry.slug,
    title: entry.title,
    tags: entry.tags,
    related: related.map((item) => ({
      ...item,
      url: `../../${item.url}`,
      featuredImage: `../../${item.featuredImage}`,
    })),
  })};
    </script>
</body>`,
  );

  return { html, toc };
}

export function loadPostTemplate(root) {
  return fs.readFileSync(path.join(root, 'post.html'), 'utf8');
}
