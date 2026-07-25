// Single Article Viewer Controller
document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get('slug') || 'dotnet-evolution-with-ai';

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

    const fallbackPosts = [
        {
            "title": ".NET Evolution with AI: How Artificial Intelligence Is Transforming Modern .NET Development",
            "slug": "dotnet-evolution-with-ai",
            "date": "2026-07-26",
            "author": "Yash Prajapati",
            "readingTime": "7 min read",
            "featuredImage": "images/tech-blog.png",
            "description": "Explore how AI is transforming the .NET ecosystem with Semantic Kernel, Microsoft.Extensions.AI, ML.NET, Azure AI Services, and real-world C# enterprise applications.",
            "tags": [".NET", "AI", "Semantic Kernel", "C#", "Azure AI", "ML.NET"],
            "category": "AI & .NET Development"
        },
        {
            "title": "Building My Portfolio with GitHub Pages",
            "slug": "building-my-portfolio-with-github-pages",
            "date": "2026-07-25",
            "author": "Yash Prajapati",
            "readingTime": "6 min read",
            "featuredImage": "images/tech-blog.png",
            "description": "A comprehensive technical breakdown on how I engineered a modern, responsive, and SEO-optimized .NET developer portfolio using GitHub Pages, Markdown, and custom CSS.",
            "tags": [".NET", "GitHub Pages", "WebDev", "Architecture", "CSS3"],
            "category": "Web Development"
        }
    ];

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

                if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                    val = val.slice(1, -1);
                }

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
        try {
            const indexResponse = await fetch('posts/posts.json');
            if (indexResponse.ok) {
                allPosts = await indexResponse.json();
            } else {
                allPosts = fallbackPosts;
            }
        } catch (e) {
            allPosts = fallbackPosts;
        }

        // Fetch Markdown content
        let markdownText = "";
        try {
            const markdownResponse = await fetch(`posts/${slug}.md`);
            if (markdownResponse.ok) {
                markdownText = await markdownResponse.text();
            } else {
                throw new Error('Post file not found');
            }
        } catch (e) {
            console.warn(`Could not fetch posts/${slug}.md via fetch(). Trying fallback content...`, e);
            // Local fallback text for demo/local file:// view
            markdownText = getFallbackMarkdown(slug);
        }

        const { metadata, content } = parseFrontmatter(markdownText);
        const manifestPost = allPosts.find(p => p.slug === slug) || {};
        const articleData = { ...manifestPost, ...metadata };

        // Populate Header Metadata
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

        // Update Page SEO Title
        document.title = `${articleData.title || 'Article'} | Yash Prajapati`;

        // Render Markdown HTML
        if (typeof marked !== 'undefined') {
            marked.setOptions({ gfm: true, breaks: true });
            postBody.innerHTML = marked.parse(content);
        } else {
            postBody.innerHTML = `<pre>${content}</pre>`;
        }

        // Highlight Syntax
        if (typeof Prism !== 'undefined') {
            Prism.highlightAll();
        }

        // Build Table of Contents
        buildTOC();

        // Build Prev/Next Navigation
        buildPrevNext(slug);

        // Build Related Posts
        buildRelated(articleData);

        // Setup Share Buttons
        setupShareButtons(articleData);

    } catch (error) {
        console.error('Error rendering blog post:', error);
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

    // Dynamic TOC Generator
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

        tocList.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('href').slice(1);
                const targetElement = document.getElementById(targetId);
                if (targetElement) {
                    window.scrollTo({
                        top: targetElement.offsetTop - 95,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }

    function buildPrevNext(currentSlug) {
        if (!allPosts || allPosts.length === 0) return;

        const currentIndex = allPosts.findIndex(p => p.slug === currentSlug);
        if (currentIndex === -1) return;

        const prevPost = allPosts[currentIndex + 1];
        const nextPost = allPosts[currentIndex - 1];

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

    function buildRelated(currentPost) {
        if (!relatedPostsContainer || !allPosts || allPosts.length === 0) return;

        const related = allPosts.filter(p => {
            if (p.slug === currentPost.slug) return false;
            const hasCommonTag = Array.isArray(p.tags) && Array.isArray(currentPost.tags) &&
                p.tags.some(t => currentPost.tags.includes(t));
            return hasCommonTag || p.category === currentPost.category;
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

    function setupShareButtons(post) {
        const pageUrl = encodeURIComponent(window.location.href);
        const titleText = encodeURIComponent(post.title || document.title);

        const shareLinkedIn = document.getElementById('share-linkedin');
        const shareTwitter = document.getElementById('share-twitter');
        const shareCopy = document.getElementById('share-copy');

        if (shareLinkedIn) shareLinkedIn.href = `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`;
        if (shareTwitter) shareTwitter.href = `https://twitter.com/intent/tweet?url=${pageUrl}&text=${titleText}`;
        if (shareCopy) {
            shareCopy.addEventListener('click', (e) => {
                e.preventDefault();
                navigator.clipboard.writeText(window.location.href).then(() => {
                    showToast('Article URL copied to clipboard!');
                }).catch(() => {
                    showToast('Link copied to clipboard!');
                });
            });
        }
    }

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
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    function getFallbackMarkdown(postSlug) {
        if (postSlug === 'dotnet-evolution-with-ai') {
            return `---
title: ".NET Evolution with AI: How Artificial Intelligence Is Transforming Modern .NET Development"
slug: "dotnet-evolution-with-ai"
date: "2026-07-26"
author: "Yash Prajapati"
readingTime: "7 min read"
featuredImage: "images/tech-blog.png"
description: "Explore how AI is transforming the .NET ecosystem with Semantic Kernel, Microsoft.Extensions.AI, ML.NET, Azure AI Services, and real-world C# enterprise applications."
tags: [".NET", "AI", "Semantic Kernel", "C#", "Azure AI", "ML.NET"]
category: "AI & .NET Development"
---

Artificial Intelligence (AI) is reshaping the software development landscape, and the .NET ecosystem is evolving alongside it. Once known primarily as a powerful framework for building enterprise applications, APIs, desktop software, and cloud services, .NET has become an excellent platform for integrating intelligent features into modern applications. From AI-powered chatbots and recommendation systems to code generation and predictive analytics, developers can now build smarter applications faster than ever before.

## The Evolution of .NET

Since its introduction in 2002, Microsoft's .NET framework has continuously evolved. What started as a Windows-focused framework has transformed into a modern, open-source, cross-platform development platform.

* Introduction of .NET Core for cross-platform development.
* Open-source development with community contributions.
* Unified .NET platform (.NET 5, .NET 6, .NET 7, .NET 8, and newer releases).
* High-performance runtime improvements.
* Seamless integration with Azure services.

## AI Technologies in .NET

### 1. Microsoft.Extensions.AI
Microsoft introduced \`Microsoft.Extensions.AI\` to simplify working with AI models in .NET applications.

### 2. Semantic Kernel
Semantic Kernel is Microsoft's SDK for building AI-powered applications, combining large language models (LLMs) with C# business logic.

### 3. ML.NET
ML.NET enables developers to build, train, and deploy machine learning models using C#.

## Conclusion

The evolution of .NET with AI marks a significant step forward for software development. AI is no longer an optional enhancement—it is becoming a core capability in modern enterprise applications.`;
        }

        return `---
title: "Building My Portfolio with GitHub Pages"
slug: "building-my-portfolio-with-github-pages"
date: "2026-07-25"
author: "Yash Prajapati"
readingTime: "6 min read"
featuredImage: "images/tech-blog.png"
description: "A comprehensive technical breakdown on how I engineered a modern, responsive, and SEO-optimized .NET developer portfolio using GitHub Pages, Markdown, and custom CSS."
tags: [".NET", "GitHub Pages", "WebDev", "Architecture", "CSS3"]
category: "Web Development"
---

# Introduction

As a **Senior .NET Developer & Solution Architect**, having a clean, lightning-fast personal portfolio is essential to showcase technical expertise, architecture patterns, and open-source contributions.

In this article, I'll walk you through how I built my portfolio website hosted on **GitHub Pages**, incorporating a custom CSS design system, responsive layouts, client-side Markdown article rendering, and rich SEO metadata.`;
    }
});
