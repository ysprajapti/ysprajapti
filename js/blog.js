// Blog Listing Page Controller
document.addEventListener('DOMContentLoaded', async () => {
    const postsContainer = document.getElementById('blog-posts-grid');
    const tagsContainer = document.getElementById('tag-filters');
    const searchInput = document.getElementById('blog-search-input');
    const paginationContainer = document.getElementById('pagination-container');
    const resultsCount = document.getElementById('results-count');

    if (!window.Content) {
        console.error('js/content.js must be loaded before js/blog.js');
        return;
    }

    const { fetchManifest, sortPosts, postUrl, formatDate, escapeHtml, param } = window.Content;

    let allPosts = [];
    let filteredPosts = [];
    let currentTag = param('tag') || 'All';
    let currentPage = 1;
    const postsPerPage = 6;

    allPosts = sortPosts(await fetchManifest());

    // Unknown tag in the URL (e.g. a stale share link) falls back to "All".
    if (currentTag !== 'All' && !allPosts.some(post => (post.tags || []).includes(currentTag))) {
        currentTag = 'All';
    }
    if (searchInput && param('q')) {
        searchInput.value = param('q');
    }

    renderTags();
    applyFilters();

    /* ------------------------------------------------------------- tag pills */

    function renderTags() {
        if (!tagsContainer) return;

        const tagsSet = new Set(['All']);
        allPosts.forEach(post => (post.tags || []).forEach(tag => tagsSet.add(tag)));

        tagsContainer.innerHTML = Array.from(tagsSet).map(tag => `
            <button type="button" class="tag-btn ${tag === currentTag ? 'active' : ''}"
                data-tag="${escapeHtml(tag)}" aria-pressed="${tag === currentTag}">${escapeHtml(tag)}</button>
        `).join('');

        tagsContainer.onclick = (event) => {
            const btn = event.target.closest('.tag-btn');
            if (!btn) return;

            currentTag = btn.getAttribute('data-tag');
            currentPage = 1;

            tagsContainer.querySelectorAll('.tag-btn').forEach(b => {
                const isActive = b === btn;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-pressed', String(isActive));
            });

            applyFilters();
            syncUrl();
        };
    }

    /* -------------------------------------------------------------- filtering */

    function applyFilters() {
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

        filteredPosts = allPosts.filter(post => {
            const tags = post.tags || [];
            const matchesTag = currentTag === 'All' || tags.includes(currentTag);
            const matchesQuery = !query ||
                String(post.title).toLowerCase().includes(query) ||
                String(post.description).toLowerCase().includes(query) ||
                String(post.category || '').toLowerCase().includes(query) ||
                tags.some(t => String(t).toLowerCase().includes(query));

            return matchesTag && matchesQuery;
        });

        if (resultsCount) {
            resultsCount.textContent = `Showing ${filteredPosts.length} article${filteredPosts.length === 1 ? '' : 's'}`;
        }

        renderPosts();
        renderPagination();
    }

    function syncUrl() {
        const params = new URLSearchParams();
        if (currentTag !== 'All') params.set('tag', currentTag);
        const query = searchInput ? searchInput.value.trim() : '';
        if (query) params.set('q', query);

        const next = params.toString() ? `?${params}` : location.pathname;
        history.replaceState(null, '', next);
    }

    if (searchInput) {
        let debounce;
        searchInput.addEventListener('input', () => {
            currentPage = 1;
            clearTimeout(debounce);
            debounce = setTimeout(() => {
                applyFilters();
                syncUrl();
            }, 120);
        });
    }

    /* ---------------------------------------------------------------- render */

    function renderPosts() {
        if (!postsContainer) return;

        if (filteredPosts.length === 0) {
            postsContainer.innerHTML = `
                <div class="no-results fade-in visible">
                    <i class="fas fa-search" aria-hidden="true"></i>
                    <h3>No Articles Found</h3>
                    <p>Try searching for a different keyword or select another tag filter.</p>
                </div>
            `;
            return;
        }

        const startIndex = (currentPage - 1) * postsPerPage;
        const pagePosts = filteredPosts.slice(startIndex, startIndex + postsPerPage);

        postsContainer.innerHTML = pagePosts.map(post => {
            const link = postUrl(post.slug);
            return `
            <article class="project-card blog-card fade-in visible">
                <div class="blog-card-image-wrapper">
                    <img src="${escapeHtml(post.featuredImage || 'images/tech-blog.png')}" alt="${escapeHtml(post.title)}" class="blog-card-image" loading="lazy">
                    <span class="blog-card-category">${escapeHtml(post.category || 'Engineering')}</span>
                </div>
                <div class="blog-card-body">
                    <div class="blog-card-meta">
                        <span><i class="far fa-calendar-alt" aria-hidden="true"></i> ${escapeHtml(formatDate(post.date))}</span>
                        <span><i class="far fa-clock" aria-hidden="true"></i> ${escapeHtml(post.readingTime || '5 min read')}</span>
                    </div>
                    <h3 class="blog-card-title">
                        <a href="${link}">${escapeHtml(post.title)}</a>
                    </h3>
                    <p class="blog-card-excerpt">${escapeHtml(post.description)}</p>
                    <div class="tech-stack margin-vertical">
                        ${(post.tags || []).map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}
                    </div>
                    <div class="blog-card-footer">
                        <a href="${link}" class="btn primary-btn btn-sm">
                            Read Article <i class="fas fa-arrow-right" aria-hidden="true"></i>
                        </a>
                    </div>
                </div>
            </article>`;
        }).join('');
    }

    /* ------------------------------------------------------------ pagination */

    function renderPagination() {
        if (!paginationContainer) return;

        const totalPages = Math.ceil(filteredPosts.length / postsPerPage);
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let pagesHtml = `
            <button type="button" class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} data-page="prev" aria-label="Previous page">
                <i class="fas fa-chevron-left" aria-hidden="true"></i> Prev
            </button>
        `;

        for (let i = 1; i <= totalPages; i++) {
            pagesHtml += `
                <button type="button" class="pagination-btn ${i === currentPage ? 'active' : ''}" data-page="${i}"
                    aria-current="${i === currentPage ? 'page' : 'false'}">${i}</button>
            `;
        }

        pagesHtml += `
            <button type="button" class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} data-page="next" aria-label="Next page">
                Next <i class="fas fa-chevron-right" aria-hidden="true"></i>
            </button>
        `;

        paginationContainer.innerHTML = pagesHtml;

        paginationContainer.onclick = (event) => {
            const btn = event.target.closest('[data-page]');
            if (!btn || btn.disabled) return;

            const value = btn.getAttribute('data-page');
            if (value === 'prev' && currentPage > 1) currentPage--;
            else if (value === 'next' && currentPage < totalPages) currentPage++;
            else if (value !== 'prev' && value !== 'next') currentPage = parseInt(value, 10);

            renderPosts();
            renderPagination();
            window.scrollTo({ top: 300, behavior: 'smooth' });
        };
    }
});
