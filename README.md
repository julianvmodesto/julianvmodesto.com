# julianvmodesto.com

Personal website and blog served with Caddy on Google Cloud Run.

## Structure

- `static/` — Landing page (`index.html`), custom `404.html`, `robots.txt`, and static assets.
- `blog/` — Hugo blog using custom minimal layouts (`blog/layouts/`) and Markdown content (`blog/content/`).
- `Caddyfile` — HTTP server configuration, redirects, `/now` rewrite, caching, and security headers.
- `Dockerfile` — Multi-stage build (Hugo + Caddy).
- `tests/` — Playwright header, ARIA, RSS, and light/dark visual snapshot tests.

## Local Development & Testing

Requires Node.js 22+ and Docker.

```bash
npm ci
npx playwright install chromium
npm test
```

Playwright builds the `Dockerfile` image, runs it via Docker, and verifies `/`, `/blog/`, `/now`, `/blog/index.xml`, `/robots.txt`, and `/404`.

To update visual baselines after intentional UI changes:

```bash
npm run test:update-snapshots
```

## Adding Blog Posts

Add Markdown files under `blog/content/` (e.g., `blog/content/my-post.md`) with front matter:

```yaml
---
title: My Post
date: 2026-01-01
description: Short summary.
---
```

## Deployment

Pushes to `master` run the Playwright test suite via `.github/workflows/test.yml` and, on success, build with BuildKit, push to Artifact Registry (`us-central1-docker.pkg.dev/julian-modesto/julianvmodesto-web`), and deploy to Cloud Run via `.github/workflows/cloud-run.yml`.
