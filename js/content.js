/**
 * Shared browser content layer.
 *
 * Works at any page depth (site root, /posts/<slug>/, or a project subpath)
 * by resolving against the location of this script instead of hardcoding a
 * base path. Generated data is fetched fresh so a newly published post shows
 * up immediately after GitHub Pages rebuilds.
 */
(function (global) {
    'use strict';

    var script = document.currentScript ||
        Array.prototype.slice.call(document.scripts).filter(function (s) {
            return /js\/content\.js/.test(s.src);
        })[0];

    var BASE = script ? new URL('../', script.src).href : new URL('./', location.href).href;

    function url(relativePath) {
        return new URL(String(relativePath).replace(/^\/+/, ''), BASE).href;
    }

    function escapeHtml(value) {
        return String(value === undefined || value === null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function slugify(text) {
        return String(text || '')
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/['\u2019]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .replace(/-{2,}/g, '-');
    }

    function formatDate(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return String(value || '');
        return new Date(value + 'T00:00:00Z').toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC'
        });
    }

    function sortPosts(posts) {
        return posts.slice().sort(function (a, b) {
            var byDate = String(b.date || '').localeCompare(String(a.date || ''));
            return byDate !== 0 ? byDate : String(a.title || '').localeCompare(String(b.title || ''));
        });
    }

    function postUrl(slug) {
        return url('posts/' + slug + '/');
    }

    function param(name) {
        return new URLSearchParams(location.search).get(name) || '';
    }

    /**
     * Fetches the generated manifest. `no-store` matters because GitHub Pages
     * serves it with a long cache lifetime; without it a fresh post can stay
     * invisible for hours in a returning visitor's browser.
     */
    async function fetchManifest() {
        try {
            var response = await fetch(url('posts/posts.json'), { cache: 'no-store' });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            var data = await response.json();
            if (!Array.isArray(data)) throw new Error('manifest is not an array');
            return data;
        } catch (error) {
            var fallback = global.__POSTS_FALLBACK__;
            if (Array.isArray(fallback) && fallback.length) {
                console.warn('Using generated offline fallback for posts:', error.message);
                return fallback;
            }
            console.error('Unable to load posts manifest:', error);
            return [];
        }
    }

    /**
     * Minimal HTML sanitizer for rendered Markdown: removes script/style/iframe
     * elements and inline event handlers. Content is authored by the site owner,
     * but this prevents a pasted snippet from becoming executable.
     */
    function sanitize(html) {
        var template = document.createElement('template');
        template.innerHTML = html;

        template.content.querySelectorAll('script,style,iframe,object,embed,form').forEach(function (node) {
            node.remove();
        });

        template.content.querySelectorAll('*').forEach(function (node) {
            Array.prototype.slice.call(node.attributes).forEach(function (attribute) {
                var name = attribute.name.toLowerCase();
                var value = String(attribute.value || '');
                if (name.indexOf('on') === 0 || /^\s*javascript:/i.test(value)) {
                    node.removeAttribute(attribute.name);
                }
            });
        });

        return template.innerHTML;
    }

    global.Content = {
        base: BASE,
        url: url,
        postUrl: postUrl,
        escapeHtml: escapeHtml,
        slugify: slugify,
        formatDate: formatDate,
        sortPosts: sortPosts,
        fetchManifest: fetchManifest,
        sanitize: sanitize,
        param: param
    };
})(window);
