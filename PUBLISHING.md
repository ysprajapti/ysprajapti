# Publishing Guide — Issue → Post → GitHub Pages

This site is a **static** GitHub Pages site, so there is no server that can accept a form
POST. Instead, publishing goes through GitHub Issues:

```
GitHub Issue (form)  ->  GitHub Action  ->  posts/<slug>.md  ->  generated pages/feeds  ->  commit  ->  Pages redeploy
```

You never handle a token in the browser. The Action uses the repository's own
`GITHUB_TOKEN`, limited to the single workflow run.

---

## 1. Publish an article (day-to-day)

1. Open **Issues → New issue → “Publish a Blog Post”**.
2. Put the article title in the **issue title** (replace `Post title goes here`).
3. Fill in:

   | Field | Notes |
   |---|---|
   | Summary | 1–2 sentences; used on the card, in search and social previews |
   | Category | one bucket, e.g. `.NET Architecture` |
   | Tags | comma separated; drives filters and “related articles” |
   | Slug | optional; derived from the title otherwise. **Permanent** |
   | Hero image | optional; repo path, https URL, or a pasted image URL |
   | Reading time | optional; computed from the word count otherwise |
   | Content | Markdown body — paste images straight into the box |

4. Press **Submit new issue**. In ~1 minute the Action:
   - writes `posts/<slug>.md` (frontmatter + body),
   - downloads pasted GitHub images into `images/posts/` and rewrites the links,
   - regenerates `posts/posts.json`, `posts/fallback.js`, `sitemap.xml`, `rss.xml`,
   - pre-renders `posts/<slug>/index.html` (real HTML, real SEO tags),
   - commits and pushes, then comments the live URL and closes the issue.

Live URL: `https://<org>.github.io/posts/<slug>/`

### Markdown cheatsheet

````markdown
## Section heading        -> appears in the Table of Contents
### Sub heading           -> nested TOC entry

**bold**, *italic*, `code`, [link](https://example.com)

- bullet
- list

> quote

```csharp
public sealed class Example { }
```
````

Images: drag-and-drop into the Content box; the Action re-hosts them, so the
article does not depend on GitHub attachment URLs.

---

## 2. One-time setup

### 2.1 Create the organization and the site repository (free)

1. Create the org at `https://github.com/organizations/plan` (Free plan).
2. In the personal repo: **Settings → General → Danger zone → Transfer ownership** →
   move `ysprajapti/ysprajapti` to the new org.
3. In the org repo: **Settings → General → Repository name** → rename it to exactly
   `<org>.github.io` (for example `myorg.github.io`).

   An *organization site* must be named `<org>.github.io`. That is what serves the
   site at the domain root (`https://myorg.github.io/`) with no sub-path.

4. **Settings → Pages** → Source: **Deploy from a branch** → branch `main`, folder `/ (root)`.
5. Point your local clone at the new remote:

   ```powershell
   git remote set-url origin https://github.com/<org>/<org>.github.io.git
   ```

6. Rewrite the site's absolute URLs and regenerate feeds:

   ```powershell
   npm install
   node tools/stamp-site-urls.mjs --base-url https://<org>.github.io/ --owner <org> --repo <org>.github.io
   git add -A
   git commit -m "Move site to <org>.github.io"
   git push
   ```

   Nothing else hardcodes the domain: canonical links, Open Graph, JSON-LD, the
   contact-form redirect, `sitemap.xml`, `rss.xml` and `robots.txt` are all derived
   from `site.config.json`.

7. Create the labels used by the pipeline: **Issues → Labels → New label**
   - `publish` — triggers publishing
   - `published` — set automatically; prevents re-publishing

### 2.2 About `ysprajapti.io`

`.io` domains are never free, and `ysprajapti.io` currently has **no DNS records at
all**, so it cannot be attached to GitHub Pages. The zero-cost equivalent is
`https://<org>.github.io/`, which this repo now targets.

If you buy the domain later, the switch is: add a `CNAME` file containing the bare
domain, add the apex `A` records (`185.199.108.153`, `185.199.109.153`,
`185.199.110.153`, `185.199.111.153`), a `www` `CNAME` to `<org>.github.io`, then run
`node tools/stamp-site-urls.mjs --base-url https://ysprajapti.io/`. No page edits.

---

## 3. Local development

```powershell
npm install

npm run build       # regenerate manifest, feeds, static post pages
npm run build:check # CI mode: fails if generated files are stale
npm run validate    # content + link + template checks

# preview (must be served over HTTP, not file://, so fetch works)
python -m http.server 8080
# http://localhost:8080/
```

Test a publish without touching GitHub:

```powershell
$env:ISSUE_BODY = "### Summary`n`nTest.`n`n### Category`n`nTesting`n`n### Tags`n`ntest`n`n### Content`n`n## Hello`n`nBody."
$env:ISSUE_TITLE = "Local test"
node tools/publish-from-issue.mjs
```

Delete the generated `posts/<slug>.md` afterwards and run `npm run build`; the stale
page is removed automatically.

---

## 4. What gets generated vs. what you edit

| Edit by hand | Generated (never edit) |
|---|---|
| `posts/*.md` (via issues) | `posts/posts.json` |
| `index.html`, `blog.html`, `post.html` | `posts/fallback.js` |
| `style.css`, `script.js`, `js/*.js` | `posts/<slug>/index.html` |
| `site.config.json` | `sitemap.xml`, `rss.xml`, `robots.txt` |
| — | `posts/.generated.json` |

`post.html` is the layout template for every generated article, so a layout change is
made once and applied on the next publish/build.

---

## 5. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Issue submitted, nothing happened | The `publish` label does not exist, or the body has no `### Content` heading. Create the label, then remove/re-add it. |
| Action failed, “slug already exists” | Slugs are permanent. Choose another Slug. To replace a post, delete/rename `posts/<slug>.md` first. |
| Comment says published, page 404s | Pages takes ~1 minute. Check **Actions → pages build** and hard-refresh (Ctrl+F5). |
| Blog list is stale after publishing | The manifest is fetched with `cache: no-store`; a hard refresh clears the old HTML. |
| Image missing | Only GitHub-hosted pasted images are re-hosted. Other URLs are kept as-is and must be public. Images over 10 MB are rejected. |
| Two posts, same tags, no “related” | Related posts need a shared tag or category. |
| `npm run build:check` fails locally | Generated files are stale: run `npm run build` and commit. |

---

## 6. Known limits of this design

- **No drafts.** Submitting the issue publishes. To stage an article, keep the text in
  a local file (or a closed issue) until it is ready.
- **Publish latency** is GitHub Pages' build (~30–90 s), not the Action.
- **Slugs are immutable**; renaming changes the URL and requires a redirect if the old
  one was shared.
- **No visual editor.** Issue forms give structured metadata + Markdown, not a WYSIWYG
  block editor. That is the trade-off for zero cost and zero browser secrets.
- **One repository write per publish**, committed as `github-actions[bot]`.
