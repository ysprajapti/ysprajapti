---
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

In this article, I'll walk you through how I built my portfolio website hosted on **GitHub Pages**, incorporating a custom CSS design system, responsive layouts, client-side Markdown article rendering, and rich SEO metadata.

> **Key Takeaway**: Hosting a portfolio on GitHub Pages with static HTML5, CSS3, and client-side Markdown rendering eliminates server maintenance, costs nothing, and delivers near-instant page load times.

---

## 1. Why GitHub Pages for a .NET Developer?

While my day-to-day engineering revolves around **.NET 8/10 Core**, **ASP.NET Core Web APIs**, and **SCADA systems**, choosing GitHub Pages for portfolio hosting offers several key advantages:

1. **Zero Hosting Costs**: Free SSL certificate and global CDN distribution.
2. **Git-Native Workflow**: Pushing a commit automatically triggers GitHub Actions to deploy updates.
3. **High Performance**: Pre-rendered static assets load in under **500ms** worldwide.
4. **Markdown Integration**: Technical documentation and blogs can be managed entirely as `.md` files.

---

## 2. System Architecture & Tech Stack

Here is an overview of the stack powering this website:

- **Core Structure**: HTML5 Semantic Elements (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`).
- **Styling & Theme**: Vanilla CSS3 using custom CSS properties (`:root`) for instant Light/Dark mode toggling.
- **Typography**: Google Fonts (`Outfit` for headlines, `Plus Jakarta Sans` for body copy).
- **Blog Engine**: Markdown rendering via `Marked.js` and syntax highlighting via `Prism.js`.
- **Search & Filtering**: Client-side JavaScript filtering on a local JSON manifest (`posts.json`).

```csharp
// Example: .NET 8 Background Worker Service for Data Processing
public class SensorTelemetryWorker : BackgroundService
{
    private readonly ILogger<SensorTelemetryWorker> _logger;

    public SensorTelemetryWorker(ILogger<SensorTelemetryWorker> logger)
    {
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            _logger.LogInformation("Processing SCADA sensor telemetry at: {time}", DateTimeOffset.Now);
            await Task.Delay(5000, stoppingToken);
        }
    }
}
```

---

## 3. Designing a Modern Yellow & White AI Theme

A great developer portfolio must captivate visitors immediately. I chose a **Yellow and White AI-inspired aesthetic** for Light Mode, paired with a sleek **Dark Slate & Yellow Glow** mode for night viewing.

Here is a snippet of the CSS variables powering the theme:

```css
:root {
    /* Default Theme: Yellow & White */
    --bg-color: #ffffff;
    --bg-surface: #fafaf7;
    --card-bg: #ffffff;
    --text-primary: #0f172a;
    --text-secondary: #475569;
    --accent-primary: #eab308; /* Rich Gold */
    --accent-bright: #facc15;  /* Electric Yellow */
    --border-color: rgba(234, 179, 8, 0.35);
}

body.dark-mode {
    /* Dark Mode: Slate & Yellow Neon */
    --bg-color: #0f172a;
    --card-bg: #1e293b;
    --text-primary: #ffffff;
    --text-secondary: #cbd5e1;
    --accent-primary: #facc15;
    --border-color: #334155;
}
```

---

## 4. Markdown-Driven Blog System Without a Backend

To write articles easily, I implemented a static Markdown reader. When a visitor navigates to an article page (`post.html?slug=building-my-portfolio-with-github-pages`), the client-side script performs three steps:

1. **Fetches the `.md` file** via HTTP `fetch()`.
2. **Parses YAML Frontmatter** to extract metadata (Title, Author, Date, Tags).
3. **Renders HTML & Code Syntax**: Converts Markdown to HTML using `Marked.js` and applies C# / SQL / JS highlighting with `Prism.js`.

```javascript
// Lightweight Frontmatter Parser
function parseFrontmatter(text) {
    const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
    const match = text.match(frontmatterRegex);
    
    if (!match) return { metadata: {}, content: text };

    const metadataLines = match[1].split('\n');
    const metadata = {};

    metadataLines.forEach(line => {
        const [key, ...valueParts] = line.split(':');
        if (key && valueParts.length) {
            let value = valueParts.join(':').trim().replace(/^["']|["']$/g, '');
            metadata[key.trim()] = value;
        }
    });

    return { metadata, content: match[2] };
}
```

---

## 5. SEO Optimization & Schema Markup

To ensure high visibility on search engines, every article automatically generates structured data:

- **JSON-LD `BlogPosting` Schema**: Helps Google index article titles, authors, and publication dates.
- **Open Graph Meta Tags**: Custom titles and preview images for sharing on LinkedIn and Twitter.
- **Canonical Links**: Prevents duplicate content issues.

---

## Conclusion

Building this portfolio with GitHub Pages and a Markdown blog engine has provided a seamless platform to share technical tutorials, SCADA architecture patterns, and C# performance insights.

Feel free to check out the [GitHub Repository](https://github.com/ysprajapti/ysprajapti.github.io) and customize it for your own personal developer site!
