# Yash Prajapati | .NET Developer & Solution Architect Portfolio

Welcome to the personal portfolio website of **Yash Prajapati**, a Senior .NET Developer & Solution Architect with 5+ years of experience specializing in .NET 8/10, ASP.NET Core, C# Multi-threading, SCADA systems, Self-Hosted Console Applications, Framework to Core Migrations, Code Security Audits, and Clean Architecture.

Live Website: [https://ysprajapti.github.io/ysprajapti/](https://ysprajapti.github.io/ysprajapti/)

Publishing an article: open an issue with the **“Publish a Blog Post”** template — see
[PUBLISHING.md](PUBLISHING.md).

---

## Architecture

```
GitHub Issue (form)
        │
        ▼
.github/workflows/publish-post.yml ──► tools/publish-from-issue.mjs
        │                                      │
        │                                      ├─► posts/<slug>.md        (source of truth)
        │                                      └─► npm run build
        │                                                │
        │                        ┌───────────────────────┴───────────────────────┐
        │                        ▼                                               ▼
        │              posts/posts.json, posts/fallback.js          posts/<slug>/index.html
        │              sitemap.xml, rss.xml, robots.txt             (pre-rendered article)
        ▼
GitHub Pages (static, zero cost)
```

| Layer | Files |
|---|---|
| Page shells | `index.html`, `blog.html`, `post.html`, `404.html` |
| Shared runtime | `script.js` (nav, theme, scroll-spy), `js/content.js` (manifest, URLs, escaping) |
| Controllers | `js/blog.js` (search/filter/pagination), `js/post.js` (TOC, share, related) |
| Content source | `posts/*.md` — YAML frontmatter + Markdown |
| Build tooling | `tools/build.mjs`, `tools/validate.mjs`, `tools/publish-from-issue.mjs`, `tools/stamp-site-urls.mjs` |
| Generated | `posts/posts.json`, `posts/fallback.js`, `posts/<slug>/index.html`, `sitemap.xml`, `rss.xml`, `robots.txt` |

Nothing hardcodes the site URL: `site.config.json` is the single source, and
`tools/stamp-site-urls.mjs` rewrites every absolute URL when the hosting changes.

```powershell
npm install
npm run build      # regenerate manifest, feeds and article pages
npm run validate   # content, links and template contract checks
```

---

## Technical Stack & Features
- **Frontend**: HTML5, Vanilla CSS3 (Custom Design System with Glassmorphism and Micro-animations), JavaScript (ES6+).
- **Blog**: Markdown articles published from GitHub Issues, pre-rendered to static HTML with per-article Open Graph/JSON-LD metadata.
- **Theme Support**: Default Light Mode (Yellow & White) with toggleable Dark Mode (Slate Indigo & Yellow Glow).
- **SEO & Performance**: JSON-LD Person/Article Schema Markup, Open Graph meta tags, Twitter Cards, Semantic HTML5, sitemap and RSS generation, fully responsive across mobile, tablet, and desktop devices.

---

-------------------------07/25/2026-----------------------------

## Change Log - July 25, 2026

### 1. Theme & Visual Design Overhaul
- **Default Light Theme (Yellow & White)**: Configured clean, crisp Yellow & White light theme as default on page load.
- **Dark Mode**: Configured high-contrast Dark Slate theme with glowing yellow and indigo accents.
- **Badge Font Contrast Fix**: Fixed text contrast on hero profile floating badges (`.floating-tech-badge`), ensuring bright white text in Dark Mode and crisp dark slate text in Light Mode.

### 2. Hero Section & Layout Adjustments
- **Profile Image Placement**: Positioned `img-2.png` on the right-hand side of the hero introduction with a rotating glowing gradient ring.
- **Floating Badges**: Configured `.NET Developer`, `Solution Architect`, and `5+ Yrs Exp` floating tags around the profile image.
- **Typing Animation Update**: Cleaned typing titles to cycle through:
  - `.NET Developer`
  - `Solution Architect`
  - `Full Stack Engineer`
  - `Backend Specialist`

### 3. Work Experience Section Modernization
- **Responsive Timeline Layout**: Redesigned experience section into a modern, card-based vertical timeline (`.experience-timeline`).
- **HKRP INNOVATION PVT LTD** (`Sep 2025 - Present`):
  - Added as current lead role.
  - Tech Badges: `.NET 8 Core`, `Web API`, `SCADA`, `MySQL`, `IIS`, `Self-Host`, `Console Application`, `Migration Framework to Core`, `Security Audit`.
  - Added key responsibilities: Code Security Audit, SCADA telemetry, Framework to Core migration, MySQL & IIS deployment.
- **AllupnextITSolution** (`Jul 2023 - Aug 2025`):
  - Updated timeline dates.
  - Retained Framework Migration, Self-Hosted Services, JWT Security Overhaul, and Bot Automation.
- **Transferred Code Security Audit**: Moved the static code security audit responsibility from AllupnextITSolution to HKRP INNOVATION PVT LTD.

### 4. Technical Skills Expansion
- Added **Apache Kafka**, **RabbitMQ**, **MQTT Protocol**, and **Object Explorer** to Technical Skills.
- Grouped skills into Specialized Engineering, Languages, Frameworks, Database & Messaging, and Architecture & Tools.

### 5. Featured Projects Updates
- **ERP System for Electronic Chip Manufacturing**: Added enterprise project for real-time chip production lifecycle tracking, sequential workflows, and bottleneck dashboards.
- **Document Management**: Renamed "Banking Document Management" to "Document Management" and removed all "bank" wording across the codebase.

### 6. SEO & Accessibility Optimization
- Added **JSON-LD Person Schema Markup** for Google Search rich snippets.
- Integrated Open Graph (`og:title`, `og:image`, `og:description`), Twitter Cards, and canonical tags.
- Verified semantic HTML5 structure (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`).
