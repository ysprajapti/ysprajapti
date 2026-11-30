// Single Article Viewer Controller
document.addEventListener('DOMContentLoaded', async () => {
    const postBody = document.getElementById('post-body');
    const tocList = document.getElementById('toc-list');
    const tocContainer = document.getElementById('toc-container');
    const prevPostBtn = document.getElementById('prev-post-btn');
    const nextPostBtn = document.getElementById('next-post-btn');
    const relatedPostsContainer = document.getElementById('related-posts');
    const relatedSection = document.getElementById('related-posts-section');

    if (!window.Content) {
        console.error('js/content.js must be loaded before js/post.js');
        return;
    }

    const {
        fetchManifest, sortPosts, postUrl, url, formatDate,
        escapeHtml, slugify, sanitize, param
    } = window.Content;

    /**
     * Pre-rendered pages (posts/<slug>/index.html) already contain the article,
     * SEO tags, related posts and navigation. They only need the interactive
     * extras, so no Markdown is fetched.
     */
    const preRendered = document.body.dataset.prerendered === 'true' && window.__POST__;

    if (preRendered) {
        enhance();
        return;
    }

    const slug = param('slug') || '';

    try {
        const allPosts = sortPosts(await fetchManifest());

        if (!allPosts.length) {
            throw new Error('No posts are available yet.');
        }

        const entry = allPosts.find(post => post.slug === slug) || allPosts[0];
        const base = { ...entry };

        const markdown = await fetch(url(`posts/${entry.slug}.md`), { cache: 'no-store' })
            .then(response => {
                if (!response.ok) throw new Error(`posts/${entry.slug}.md -> HTTP ${response.status}`);
                return response.text();
            });

        const { metadata, content } = parseFrontmatter(markdown);
        const article = { ...base, ...metadata, slug: entry.slug };

        hydrateHeader(article);
        renderBody(content, article);
        buildToc();
        setupShareButtons(article);
        buildPrevNext(allPosts, entry.slug);
        buildRelated(allPosts, article);
        updateHeadTags(article, allPosts);
        highlight();
        enhance();
    } catch (error) {
        console.error('Error rendering blog post:', error);
        if (postBody) {
            postBody.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-circle" aria-hidden="true"></i>
                    <h3>Article Not Found</h3>
                    <p>The requested article could not be loaded.</p>
                    <p class="error-detail">${escapeHtml(error.message)}</p>
                    <a href="${url('blog.html')}" class="btn primary-btn margin-top-sm">Return to Blog Listing</a>
                </div>
            `;
        }
        if (tocContainer) tocContainer.style.display = 'none';
        if (relatedSection) relatedSection.style.display = 'none';
    }

    /* ------------------------------------------------------------------ setup */

    function hydrateHeader(article) {
        const setText = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };

        setText('post-title', article.title || 'Untitled Article');
        setText('post-author', article.author || 'Yash Prajapati');
        setText('post-date', formatDate(article.date));
        setText('post-reading-time', article.readingTime || '5 min read');

        const hero = document.getElementById('post-hero-image');
        if (hero) {
            hero.src = article.featuredImage || url('images/tech-blog.png');
            hero.alt = article.title || 'Article Header Image';
        }

        const tags = document.getElementById('post-tags');
        if (tags) {
            tags.innerHTML = (article.tags || []).map(tag => `
                <a href="${url('blog.html')}?tag=${encodeURIComponent(tag)}" class="post-tag-badge">${escapeHtml(tag)}</a>
            `).join('');
        }
    }

    function renderBody(markdown, article) {
        if (!postBody) return;

        if (typeof marked === 'undefined') {
            postBody.innerHTML = `<pre>${escapeHtml(markdown)}</pre>`;
            return;
        }

        const html = marked.parse(markdown, { gfm: true, breaks: true });
        postBody.innerHTML = sanitize(html);
        postBody.dataset.slug = article.slug;
    }

    /* -------------------------------------------------------------- frontmatter */

    function parseFrontmatter(text) {
        const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
        if (!match) return { metadata: {}, content: text };

        const metadata = {};
        match[1].split(/\r?\n/).forEach(line => {
            const colon = line.indexOf(':');
            if (colon === -1) return;

            const key = line.slice(0, colon).trim();
            let value = line.slice(colon + 1).trim();
            if (!key) return;

            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }

            if (value.startsWith('[') && value.endsWith(']')) {
                value = value.slice(1, -1).split(',').map(item => item.trim().replace(/^["']|["']$/g, ''));
            }

            metadata[key] = value;
        });

        return { metadata, content: match[2].trim() };
    }

    /* --------------------------------------------------------------------- toc */

    function buildToc() {
        if (!tocList || !postBody) return;

        const headings = postBody.querySelectorAll('h1, h2, h3');
        if (headings.length === 0) {
            if (tocContainer) tocContainer.style.display = 'none';
            return;
        }

        const used = new Map();
        tocList.innerHTML = '';

        headings.forEach((heading, index) => {
            let id = heading.id || slugify(heading.textContent) || `heading-${index}`;
            const seen = used.get(id) || 0;
            used.set(id, seen + 1);
            if (!heading.id && seen > 0) id = `${id}-${seen + 1}`;
            heading.id = id;

            const li = document.createElement('li');
            li.className = `toc-item toc-${heading.tagName.toLowerCase()}`;
            li.innerHTML = `<a href="#${id}">${escapeHtml(heading.textContent)}</a>`;
            tocList.appendChild(li);
        });

        bindTocLinks();
    }

    function bindTocLinks() {
        if (!tocList) return;

        tocList.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', (event) => {
                event.preventDefault();
                const target = document.getElementById(link.getAttribute('href').slice(1));
                if (target) {
                    window.scrollTo({ top: target.offsetTop - 95, behavior: 'smooth' });
                    history.replaceState(null, '', link.getAttribute('href'));
                }
            });
        });
    }

    /* ------------------------------------------------------------------- nav */

    function buildPrevNext(allPosts, currentSlug) {
        const index = allPosts.findIndex(post => post.slug === currentSlug);
        if (index === -1) return;

        const older = allPosts[index + 1];
        const newer = allPosts[index - 1];

        if (prevPostBtn) {
            prevPostBtn.innerHTML = older ? `
                <a href="${postUrl(older.slug)}" class="nav-card prev-card">
                    <span class="nav-label"><i class="fas fa-arrow-left" aria-hidden="true"></i> Previous Article</span>
                    <span class="nav-title">${escapeHtml(older.title)}</span>
                </a>` : '';
        }

        if (nextPostBtn) {
            nextPostBtn.innerHTML = newer ? `
                <a href="${postUrl(newer.slug)}" class="nav-card next-card">
                    <span class="nav-label">Next Article <i class="fas fa-arrow-right" aria-hidden="true"></i></span>
                    <span class="nav-title">${escapeHtml(newer.title)}</span>
                </a>` : '';
        }
    }

    function buildRelated(allPosts, article) {
        if (!relatedPostsContainer) return;

        const related = allPosts
            .filter(post => post.slug !== article.slug)
            .map(post => {
                const shared = (post.tags || []).filter(tag => (article.tags || []).includes(tag)).length;
                return { post, score: shared * 2 + (post.category && post.category === article.category ? 1 : 0) };
            })
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 3)
            .map(item => item.post);

        if (!related.length) {
            if (relatedSection) relatedSection.style.display = 'none';
            return;
        }

        relatedPostsContainer.innerHTML = related.map(post => `
            <div class="project-card blog-card fade-in visible">
                <div class="blog-card-image-wrapper">
                    <img src="${escapeHtml(post.featuredImage)}" alt="${escapeHtml(post.title)}" class="blog-card-image" loading="lazy">
                </div>
                <div class="blog-card-body">
                    <div class="blog-card-meta">
                        <span><i class="far fa-calendar-alt" aria-hidden="true"></i> ${escapeHtml(formatDate(post.date))}</span>
                    </div>
                    <h4 class="blog-card-title">
                        <a href="${postUrl(post.slug)}">${escapeHtml(post.title)}</a>
                    </h4>
                </div>
            </div>
        `).join('');
    }

    /* ------------------------------------------------------------------- seo */

    function updateHeadTags(article, allPosts) {
        const canonical = postUrl(article.slug);
        const image = /^https?:\/\//i.test(article.featuredImage || '')
            ? article.featuredImage
            : url(article.featuredImage || 'images/tech-blog.png');
        const fullTitle = `${article.title} | Yash Prajapati`;

        document.title = fullTitle;

        const setMeta = (selector, value) => {
            const el = document.querySelector(selector);
            if (el) el.setAttribute('content', value);
        };

        setMeta('meta[name="description"]', article.description || '');
        setMeta('meta[property="og:type"]', 'article');
        setMeta('meta[property="og:title"]', article.title || '');
        setMeta('meta[property="og:description"]', article.description || '');
        setMeta('meta[property="og:image"]', image);
        setMeta('meta[property="og:url"]', canonical);
        setMeta('meta[property="twitter:title"]', article.title || '');
        setMeta('meta[property="twitter:description"]', article.description || '');
        setMeta('meta[property="twitter:image"]', image);

        const canonicalLink = document.querySelector('link[rel="canonical"]');
        if (canonicalLink) canonicalLink.setAttribute('href', canonical);

        const schema = document.getElementById('article-schema');
        if (schema) {
            schema.textContent = JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'BlogPosting',
                headline: article.title,
                description: article.description,
                image,
                datePublished: article.date,
                dateModified: article.date,
                author: { '@type': 'Person', name: article.author || 'Yash Prajapati' },
                mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
                keywords: (article.tags || []).join(', '),
                articleSection: article.category
            });
        } else {
            const script = document.createElement('script');
            script.type = 'application/ld+json';
            script.id = 'article-schema';
            script.textContent = JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'BlogPosting',
                headline: article.title,
                description: article.description,
                image,
                datePublished: article.date,
                author: { '@type': 'Person', name: article.author || 'Yash Prajapati' },
                mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
            });
            document.head.appendChild(script);
        }
    }

    /* ---------------------------------------------------------------- share */

    function setupShareButtons(article) {
        const pageUrl = encodeURIComponent(window.location.href);
        const titleText = encodeURIComponent(article.title || document.title);

        const linkedin = document.getElementById('share-linkedin');
        const twitter = document.getElementById('share-twitter');
        const copy = document.getElementById('share-copy');

        if (linkedin) linkedin.href = `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`;
        if (twitter) twitter.href = `https://twitter.com/intent/tweet?url=${pageUrl}&text=${titleText}`;

        if (copy) {
            copy.addEventListener('click', async (event) => {
                event.preventDefault();
                try {
                    await navigator.clipboard.writeText(window.location.href);
                    showToast('Article URL copied to clipboard!');
                } catch (error) {
                    showToast('Copy failed — use the address bar.');
                }
            });
        }
    }

    /* -------------------------------------------------------------- extras */

    function highlight() {
        if (typeof Prism !== 'undefined') Prism.highlightAll();
    }

    /** Shared by both the dynamic and the pre-rendered path. */
    function enhance() {
        const article = window.__POST__ || null;

        buildTocFromExisting();
        highlight();

        if (article) {
            setupShareButtons(article);
        }

        if (article && Array.isArray(article.related) && article.related.length && relatedPostsContainer) {
            relatedPostsContainer.innerHTML = article.related.map(post => `
                <div class="project-card blog-card fade-in visible">
                    <div class="blog-card-image-wrapper">
                        <img src="${escapeHtml(post.featuredImage)}" alt="${escapeHtml(post.title)}" class="blog-card-image" loading="lazy">
                    </div>
                    <div class="blog-card-body">
                        <div class="blog-card-meta">
                            <span><i class="far fa-calendar-alt" aria-hidden="true"></i> ${escapeHtml(formatDate(post.date))}</span>
                        </div>
                        <h4 class="blog-card-title">
                            <a href="${escapeHtml(post.url)}">${escapeHtml(post.title)}</a>
                        </h4>
                    </div>
                </div>
            `).join('');
        }
    }

    /**
     * On pre-rendered pages the TOC is already in the HTML; only the smooth
     * scroll behaviour needs wiring.
     */
    function buildTocFromExisting() {
        if (!tocList) return;

        if (!tocList.children.length && postBody) {
            buildToc();
            return;
        }
        bindTocLinks();
    }

    function showToast(message) {
        let toast = document.getElementById('toast-notification');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast-notification';
            toast.className = 'toast-notification';
            toast.setAttribute('role', 'status');
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }
});
