document.addEventListener('DOMContentLoaded', () => {
    const app = document.getElementById('app');

    // Simple router based on URL search parameters
    const urlParams = new URLSearchParams(window.location.search);
    const articleParam = urlParams.get('article');
    const viewParam = urlParams.get('view');

    if (articleParam) {
        renderArticle(articleParam);
    } else if (viewParam === 'archive') {
        renderArchive();
    } else {
        renderHome();
    }

    async function fetchManifest() {
        try {
            // cache busting for local testing mostly
            const response = await fetch(`articles.json?t=${new Date().getTime()}`);
            if (!response.ok) throw new Error('Could not load articles manifest.');
            return await response.json();
        } catch (error) {
            console.error(error);
            app.innerHTML = `<div class="error">Failed to load articles. Please ensure articles.json exists.</div>`;
            return [];
        }
    }

    async function renderHome() {
        const articles = await fetchManifest();
        if (!articles.length) return;

        let html = '<div class="article-list">';
        
        // Show only top 10 for home
        const topArticles = articles.slice(0, 10);

        topArticles.forEach(article => {
            html += `
                <article class="article-item">
                    <h2><a href="?article=${encodeURIComponent(article.file)}">${escapeHtml(article.title)}</a></h2>
                    <div class="article-meta">${escapeHtml(formatDate(article.date, false))}</div>
                    <div class="article-excerpt">${escapeHtml(article.excerpt)}</div>
                    <a href="?article=${encodeURIComponent(article.file)}" class="read-more">read more &rarr;</a>
                </article>
            `;
        });

        html += '</div>';

        if (articles.length > 10) {
            html += `<div style="margin-top: 40px;"><a href="?view=archive" class="read-more">more posts &darr;</a></div>`;
        }

        app.innerHTML = html;
    }

    async function renderArchive() {
        const articles = await fetchManifest();
        if (!articles.length) return;

        let html = `
            <a href="index.html" class="back-link"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; vertical-align: -2px;"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> back to home</a>
            <h1>Archive</h1>
            <ul class="archive-list">
        `;

        articles.forEach(article => {
            html += `
                <li class="archive-item">
                    <span class="archive-date">${escapeHtml(formatDate(article.date, true))}</span>
                    <span class="archive-title"><a href="?article=${encodeURIComponent(article.file)}">${escapeHtml(article.title)}</a></span>
                </li>
            `;
        });

        html += '</ul>';
        app.innerHTML = html;
    }

    async function renderArticle(filename) {
        try {
            // Fetch the article file
            const response = await fetch(`articles/${filename}`);
            if (!response.ok) throw new Error('Article not found.');
            const rawContent = await response.text();

            // Extract frontmatter
            let content = rawContent;
            let title = '';
            let date = '';
            
            const match = content.match(/^---\n([\s\S]*?)\n---/);
            if (match) {
                const fm = match[1];
                const titleMatch = fm.match(/title:\s*(.*)/);
                const dateMatch = fm.match(/date:\s*(.*)/);
                if (titleMatch) title = titleMatch[1].replace(/['"]/g, '').trim();
                if (dateMatch) date = dateMatch[1].replace(/['"]/g, '').trim();
                
                // remove frontmatter from content to be rendered
                content = content.replace(/^---\n[\s\S]*?\n---/, '').trim();
            }

            // Fallback metadata if missing
            if (!title) title = filename.replace('.md', '');

            // Parse Markdown safely
            const htmlContent = DOMPurify.sanitize(marked.parse(content));

            document.title = `${title} - BeyondNullPtr Security Research Blog`;

            app.innerHTML = `
                <a href="index.html" class="back-link"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; vertical-align: -2px;"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> back to home</a>
                <article class="article-content">
                    <h1>${escapeHtml(title)}</h1>
                    ${date ? `<div class="article-meta">${escapeHtml(formatDate(date, false))}</div>` : ''}
                    <div class="markdown-body">
                        ${htmlContent}
                    </div>
                </article>
            `;
        } catch (error) {
            console.error(error);
            app.innerHTML = `
                <a href="index.html" class="back-link"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; vertical-align: -2px;"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> back to home</a>
                <div class="error">Failed to load article. It may have been removed or renamed.</div>
            `;
        }
    }

    // Utility for basic XSS protection in manually constructed HTML
    function escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }

    function formatDate(dateString, uppercase = false) {
        if (!dateString) return '';
        try {
            const parts = dateString.split('-');
            if (parts.length === 3) {
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const monthIdx = parseInt(parts[1], 10) - 1;
                let formatted = `${parts[0]}-${months[monthIdx]}-${parts[2]}`;
                return uppercase ? formatted.toUpperCase() : formatted;
            }
        } catch(e) {}
        return dateString;
    }
});
