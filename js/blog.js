// Blog Listing Page Controller
document.addEventListener('DOMContentLoaded', async () => {
    const postsContainer = document.getElementById('blog-posts-grid');
    const tagsContainer = document.getElementById('tag-filters');
    const searchInput = document.getElementById('blog-search-input');
    const paginationContainer = document.getElementById('pagination-container');
    const resultsCount = document.getElementById('results-count');

    // Default Fallback Data (Ensures blog works even on file:// local protocol without local server)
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
    let filteredPosts = [];
    let currentTag = 'All';
    let currentPage = 1;
    const postsPerPage = 6;

    // Fetch posts manifest or use fallback
    try {
        const response = await fetch('posts/posts.json');
        if (response.ok) {
            allPosts = await response.json();
        } else {
            allPosts = fallbackPosts;
        }
    } catch (error) {
        console.warn('Fetch blocked by browser (file:// protocol). Using embedded posts data:', error);
        allPosts = fallbackPosts;
    }

    filteredPosts = [...allPosts];
    renderTags();
    applyFilters();

    // Render tag filter buttons
    function renderTags() {
        if (!tagsContainer) return;

        const tagsSet = new Set(['All']);
        allPosts.forEach(post => {
            if (Array.isArray(post.tags)) {
                post.tags.forEach(tag => tagsSet.add(tag));
            }
        });

        tagsContainer.innerHTML = Array.from(tagsSet).map(tag => `
            <button class="tag-btn ${tag === currentTag ? 'active' : ''}" data-tag="${tag}">
                ${tag}
            </button>
        `).join('');

        tagsContainer.querySelectorAll('.tag-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                tagsContainer.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                currentTag = e.target.getAttribute('data-tag');
                currentPage = 1;
                applyFilters();
            });
        });
    }

    // Filter posts by search query and active tag
    function applyFilters() {
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

        filteredPosts = allPosts.filter(post => {
            const matchesTag = currentTag === 'All' || (post.tags && post.tags.includes(currentTag));
            const matchesQuery = !query || 
                post.title.toLowerCase().includes(query) ||
                post.description.toLowerCase().includes(query) ||
                (post.category && post.category.toLowerCase().includes(query)) ||
                (post.tags && post.tags.some(t => t.toLowerCase().includes(query)));

            return matchesTag && matchesQuery;
        });

        if (resultsCount) {
            resultsCount.textContent = `Showing ${filteredPosts.length} article${filteredPosts.length === 1 ? '' : 's'}`;
        }

        renderPosts();
        renderPagination();
    }

    // Listen to search input
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            currentPage = 1;
            applyFilters();
        });
    }

    // Render post cards for current page
    function renderPosts() {
        if (!postsContainer) return;

        if (filteredPosts.length === 0) {
            postsContainer.innerHTML = `
                <div class="no-results fade-in visible">
                    <i class="fas fa-search"></i>
                    <h3>No Articles Found</h3>
                    <p>Try searching for a different keyword or select another tag filter.</p>
                </div>
            `;
            return;
        }

        const startIndex = (currentPage - 1) * postsPerPage;
        const pagePosts = filteredPosts.slice(startIndex, startIndex + postsPerPage);

        postsContainer.innerHTML = pagePosts.map(post => `
            <article class="project-card blog-card fade-in visible">
                <div class="blog-card-image-wrapper">
                    <img src="${post.featuredImage || 'images/tech-blog.png'}" alt="${post.title}" class="blog-card-image" loading="lazy">
                    <span class="blog-card-category">${post.category || 'Engineering'}</span>
                </div>
                <div class="blog-card-body">
                    <div class="blog-card-meta">
                        <span><i class="far fa-calendar-alt"></i> ${post.date}</span>
                        <span><i class="far fa-clock"></i> ${post.readingTime || '5 min read'}</span>
                    </div>
                    <h3 class="blog-card-title">
                        <a href="post.html?slug=${post.slug}">${post.title}</a>
                    </h3>
                    <p class="blog-card-excerpt">${post.description}</p>
                    <div class="tech-stack margin-vertical">
                        ${(post.tags || []).map(tag => `<span>${tag}</span>`).join('')}
                    </div>
                    <div class="blog-card-footer">
                        <a href="post.html?slug=${post.slug}" class="btn primary-btn btn-sm">
                            Read Article <i class="fas fa-arrow-right"></i>
                        </a>
                    </div>
                </div>
            </article>
        `).join('');
    }

    // Render pagination controls
    function renderPagination() {
        if (!paginationContainer) return;

        const totalPages = Math.ceil(filteredPosts.length / postsPerPage);
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let pagesHtml = `
            <button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} id="prev-page">
                <i class="fas fa-chevron-left"></i> Prev
            </button>
        `;

        for (let i = 1; i <= totalPages; i++) {
            pagesHtml += `
                <button class="pagination-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">
                    ${i}
                </button>
            `;
        }

        pagesHtml += `
            <button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} id="next-page">
                Next <i class="fas fa-chevron-right"></i>
            </button>
        `;

        paginationContainer.innerHTML = pagesHtml;

        paginationContainer.querySelectorAll('[data-page]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                currentPage = parseInt(e.target.getAttribute('data-page'));
                renderPosts();
                renderPagination();
                window.scrollTo({ top: 300, behavior: 'smooth' });
            });
        });

        const prevBtn = document.getElementById('prev-page');
        const nextBtn = document.getElementById('next-page');

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (currentPage > 1) {
                    currentPage--;
                    renderPosts();
                    renderPagination();
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (currentPage < totalPages) {
                    currentPage++;
                    renderPosts();
                    renderPagination();
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                }
            });
        }
    }
});
