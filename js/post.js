// Single Article Viewer Controller
document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get('slug') || 'building-my-portfolio-with-github-pages';

    const postHeroImage = document.getElementById('post-hero-image');
    const postTitle = document.getElementById('post-title');
    const postAuthor = document.getElementById('post-author');
    const postDate = document.getElementById('post-date');
    const postReadingTime = document.getElementById('post-reading-time');
    const postTags = document.getElementById('post-tags');
    const postBody = document.getElementById('post-body');
    const tocList = document.getElementById('toc-list');
    const prevPostBtn = document.getElementById('prev-post-btn');
    const nextPostBtn = document.getElementById('next-post-btn');
    const relatedPostsContainer = document.getElementById('related-posts');

    let allPosts = [];

    // Parse Frontmatter & Markdown Content
    function parseFrontmatter(text) {
        const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
        const match = text.match(frontmatterRegex);

        if (!match) {
            return { metadata: {}, content: text };
        }

        const metadataLines = match[1].split('\n');
        const metadata = {};

        metadataLines.forEach(line => {
            const colonIndex = line.indexOf(':');
            if (colonIndex !== -1) {
                const key = line.slice(0, colonIndex).trim();
                let val = line.slice(colonIndex + 1).trim();

                // Handle string quotes
                if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                    val = val.slice(1, -1);
                }

                // Handle JSON array format e.g. [".NET", "CSS"]
                if (val.startsWith('[') && val.endsWith(']')) {
                    try {
                        val = JSON.parse(val);
                    } catch (e) {
                        val = val.slice(1, -1).split(',').map(s => s.trim());
                    }
                }

                metadata[key] = val;
            }
        });

        return { metadata, content: match[2] };
    }

    try {
        // Fetch posts index for prev/next/related links
        const indexResponse = await fetch('posts/posts.json');
        if (indexResponse.ok) {
            allPosts = await indexResponse.json();
        }

        // Fetch Markdown content
        const markdownResponse = await fetch(`posts/${slug}.md`);
        if (!markdownResponse.ok) throw new Error('Article not found');
        const markdownText = await markdownResponse.text();

        const { metadata, content } = parseFrontmatter(markdownText);
        const manifestPost = allPosts.find(p => p.slug === slug) || {};

        const articleData = { ...manifestPost, ...metadata };

        // Populate Article Header Metadata
        if (postTitle) postTitle.textContent = articleData.title || 'Untitled Article';
        if (postAuthor) postAuthor.textContent = articleData.author || 'Yash Prajapati';
        if (postDate) postDate.textContent = articleData.date || '';
        if (postReadingTime) postReadingTime.textContent = articleData.readingTime || '5 min read';
        if (postHeroImage) {
            postHeroImage.src = articleData.featuredImage || 'images/tech-blog.png';
            postHeroImage.alt = articleData.title || 'Article Header Image';
        }

        // Populate Tags
        if (postTags && Array.isArray(articleData.tags)) {
            postTags.innerHTML = articleData.tags.map(tag => `
                <a href="blog.html?tag=${encodeURIComponent(tag)}" class="post-tag-badge">${tag}</a>
            `).join('');
        }

        // Update Page SEO Metadata & Schema
        document.title = `${articleData.title || 'Article'} | Yash Prajapati`;
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && articleData.description) {
            metaDesc.setAttribute('content', articleData.description);
        }

        // Inject JSON-LD BlogPosting Schema
        injectSchema(articleData);

        // Convert Markdown to HTML
        if (typeof marked !== 'undefined') {
            marked.setOptions({
                gfm: true,
                breaks: true
            });
            postBody.innerHTML = marked.parse(content);
        } else {
            postBody.innerHTML = `<pre>${content}</pre>`;
        }

        // Highlight Code Blocks with Prism.js
        if (typeof Prism !== 'undefined') {
            Prism.highlightAll();
        }

        // Build Table of Contents
        buildTOC();

        // Build Prev / Next Links
        buildPrevNext(slug);

        // Build Related Posts
        buildRelated(articleData);

        // Setup Social Sharing Buttons
        setupShareButtons(articleData);

    } catch (error) {
        console.error('Error loading blog post:', error);
        if (postBody) {
            postBody.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-circle"></i>
                    <h3>Article Not Found</h3>
                    <p>The requested blog article "${slug}" could not be loaded.</p>
                    <a href="blog.html" class="btn primary-btn margin-top-sm">Return to Blog Listing</a>
                </div>
            `;
        }
    }

    // Build Table of Contents (TOC) dynamically
    function buildTOC() {
        if (!tocList || !postBody) return;

        const headings = postBody.querySelectorAll('h1, h2, h3');
        if (headings.length === 0) {
            const tocContainer = document.getElementById('toc-container');
            if (tocContainer) tocContainer.style.display = 'none';
            return;
        }

        tocList.innerHTML = '';
        headings.forEach((heading, index) => {
            const id = heading.id || `heading-${index}`;
            heading.id = id;

            const li = document.createElement('li');
            li.className = `toc-item toc-${heading.tagName.toLowerCase()}`;
            li.innerHTML = `<a href="#${id}">${heading.textContent}</a>`;
            tocList.appendChild(li);
        });

        // Smooth scroll for TOC links
        tocList.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('href').slice(1);
                const targetElement = document.getElementById(targetId);
                if (targetElement) {
                    window.scrollTo({
                        top: targetElement.offsetTop - 90,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }

    // Build Previous & Next Article navigation links
    function buildPrevNext(currentSlug) {
        if (!allPosts || allPosts.length === 0) return;

        const currentIndex = allPosts.findIndex(p => p.slug === currentSlug);
        if (currentIndex === -1) return;

        const prevPost = allPosts[currentIndex + 1]; // Older post
        const nextPost = allPosts[currentIndex - 1]; // Newer post

        if (prevPostBtn && prevPost) {
            prevPostBtn.innerHTML = `
                <a href="post.html?slug=${prevPost.slug}" class="nav-card prev-card">
                    <span class="nav-label"><i class="fas fa-arrow-left"></i> Previous Article</span>
                    <span class="nav-title">${prevPost.title}</span>
                </a>
            `;
        }

        if (nextPostBtn && nextPost) {
            nextPostBtn.innerHTML = `
                <a href="post.html?slug=${nextPost.slug}" class="nav-card next-card">
                    <span class="nav-label">Next Article <i class="fas fa-arrow-right"></i></span>
                    <span class="nav-title">${nextPost.title}</span>
                </a>
            `;
        }
    }

    // Build Related Articles cards
    function buildRelated(currentPost) {
        if (!relatedPostsContainer || !allPosts || allPosts.length === 0) return;

        const related = allPosts.filter(p => {
            if (p.slug === currentPost.slug) return false;
            const hasCommonTag = Array.isArray(p.tags) && Array.isArray(currentPost.tags) &&
                p.tags.some(t => currentPost.tags.includes(t));
            const isSameCategory = p.category === currentPost.category;
            return hasCommonTag || isSameCategory;
        }).slice(0, 3);

        if (related.length === 0) {
            const section = document.getElementById('related-posts-section');
            if (section) section.style.display = 'none';
            return;
        }

        relatedPostsContainer.innerHTML = related.map(post => `
            <div class="project-card blog-card fade-in visible">
                <div class="blog-card-image-wrapper">
                    <img src="${post.featuredImage || 'images/tech-blog.png'}" alt="${post.title}" class="blog-card-image">
                </div>
                <div class="blog-card-body">
                    <div class="blog-card-meta">
                        <span><i class="far fa-calendar-alt"></i> ${post.date}</span>
                    </div>
                    <h4 class="blog-card-title">
                        <a href="post.html?slug=${post.slug}">${post.title}</a>
                    </h4>
                </div>
            </div>
        `).join('');
    }

    // Setup Share Buttons (LinkedIn, Twitter, Copy Link)
    function setupShareButtons(post) {
        const pageUrl = encodeURIComponent(window.location.href);
        const titleText = encodeURIComponent(post.title || document.title);

        const shareLinkedIn = document.getElementById('share-linkedin');
        const shareTwitter = document.getElementById('share-twitter');
        const shareCopy = document.getElementById('share-copy');

        if (shareLinkedIn) {
            shareLinkedIn.href = `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`;
        }

        if (shareTwitter) {
            shareTwitter.href = `https://twitter.com/intent/tweet?url=${pageUrl}&text=${titleText}`;
        }

        if (shareCopy) {
            shareCopy.addEventListener('click', (e) => {
                e.preventDefault();
                navigator.clipboard.writeText(window.location.href).then(() => {
                    showToast('Article URL copied to clipboard!');
                }).catch(() => {
                    showToast('Failed to copy link');
                });
            });
        }
    }

    // Toast Notification helper
    function showToast(message) {
        let toast = document.getElementById('toast-notification');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast-notification';
            toast.className = 'toast-notification';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Inject BlogPosting JSON-LD Schema
    function injectSchema(post) {
        const schema = {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": post.title,
            "image": [window.location.origin + '/' + (post.featuredImage || 'images/tech-blog.png')],
            "datePublished": post.date,
            "author": {
                "@type": "Person",
                "name": post.author || "Yash Prajapati",
                "url": "https://ysprajapti.github.io/"
            },
            "description": post.description,
            "mainEntityOfPage": {
                "@type": "WebPage",
                "@id": window.location.href
            }
        };

        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.text = JSON.stringify(schema);
        document.head.appendChild(script);
    }
});
