---
title: "Deterministic CI-Only Validation and Immutable Deploys"
date: "2026-12-02"
author: "Johnny Dunn"
category: "tutorials"
tags: ["ci-cd", "devops", "deployment", "docker", "github-actions", "production-ops"]
excerpt: "Why we moved build verification to clean CI runners and replaced ad-hoc file syncs with SHA-pinned release scripts that preserve edge state."
image: "/assets/projects/paracosm/paracosm-docs.webp"
imageAlt: "System orchestration dashboard and pipeline documentation interface"
---

## Why Local Green Builds Mislead Distributed Teams

A test suite or static build that passes on an engineer's laptop proves only that the current working directory works alongside whatever global packages, cached environment variables, stale build artifacts, and OS-specific native binaries happen to live on that machine. Across multi-repository TypeScript workspaces and autonomous coding pipelines, local validation creates two recurring hazards: heavy parallel `next build`, `tsc`, and headless Chromium runs starve workstation memory, while untracked local `.env` overrides mask missing configuration that breaks immediately in production.

Over the past year we moved our engineering workflow to a strict CI-only validation and immutable SHA-pinned release discipline. Developer machines edit code, inspect diffs, and push scoped branches. Clean ephemeral Linux runners in GitHub Actions execute type checking, static or container builds, unit tests, and real-browser QA against the built artifact.

## Splitting Fast Pull Request Gates from Batched Release Trains

Running every browser soak test and full asset optimization pass on every commit wastes runner minutes and slows review feedback. At the same time, deploying to production automatically on every single-line merge churns containers, invalidates caches, and makes regressions harder to isolate. We split the pipeline into two distinct cadences:

| Pipeline Stage | Trigger | What Runs | What It Skips |
| --- | --- | --- | --- |
| Pull Request Gate (`pr-checks.yml`) | `pull_request` to `master` with `cancel-in-progress: true` | Clean `npm ci`, type-checked static or app build, SEO/schema export checks, targeted Playwright verification | Full Git LFS media re-compression, production image pushes, IndexNow pings |
| Batched Release Train (`production.sh <sha>`) | Explicit release or batched `master` promotion (`cancel-in-progress: false`) | Full media verification, immutable artifact packaging pinned to exact git SHA, health-probed rollout | Ad-hoc branch builds or unreviewed hotfix diffs |

Setting `cancel-in-progress: true` keyed by pull request number on PR checks cancels superseded runs immediately when a follow-up commit lands. Conversely, production deploy workflows set `cancel-in-progress: false` so an in-flight release never aborts mid-swap while queuing at most one pending deploy behind it.

## Anatomy of an Ad-Hoc Deploy Outage

The sharpest lesson behind our release rules came from watching what ad-hoc `rsync` and bare `docker compose` commands do on a shared production host. Suppose a VPS hosts an application container stack alongside an edge reverse proxy (`edge/`), live TLS certificates, runtime `.env` secrets, `docker-compose.override.yml` port bindings, and a `data/` volume holding SQLite WAL files or ingestion checkpoints.

When an operator or script improvises a release using `rsync -av --delete ./ /srv/app/` or extracts a tarball over the live directory root, `--delete` wipes untracked host-only directories (`edge/`, `.env`, `docker-compose.override.yml`). Seconds later, a bare `docker compose up -d --force-recreate` restarts the reverse proxy without its virtual-host definitions or certificates, taking every domain on the IP offline simultaneously. Worse, restarting all services indiscriminately tears down long-running background ingestion workers (`scrapers`) mid-window, creating gaps in time-series datasets.

## Designing a Hardened SHA-Pinned Release Script

To make destructive ad-hoc deploys impossible by construction, each production repository exposes exactly one release entrypoint (`scripts/deploy/production.sh <commit-sha>`) governed by five structural guards:

1. **Exact commit provenance:** The script accepts only a full or verified 40-character git commit SHA that exists on `origin/master` and has passed CI status checks via the GitHub Commit Status / Check Runs API. Dirty working trees and unmerged feature branches are rejected before SSH opens.
2. **Immutable release directories:** Application code unpacks into `/srv/app/releases/<sha>/`, never overwriting `/srv/app/shared/`. Host-owned files (`.env`, `docker-compose.override.yml`, `edge/`, `data/`) remain outside the release archive on read/write bind paths that the unpack step cannot touch.
3. **Explicit service scoping:** Stateless web and API containers roll forward by default while stateful 24/7 ingestion workers continue uninterrupted unless an explicit flag (`SCRAPERS=1`) declares that scraper code changed in the commit range.
4. **Edge config diff gate:** Any commit that modifies proxy templates must pass `nginx -t` / Caddy validation inside an isolated check container before reloading the live edge proxy gracefully (`reload`, never `rm -f`).
5. **Post-swap health verification and atomic rollback:** After switching the current release pointer and recreating web containers, the script polls internal and public HTTPS health endpoints (`/api/health`, TLS certificate expiry, HTTP 200 status, and expected build SHA header). If health checks fail within the deadline, the script re-points to the previous verified `<sha>` release directory and restores the prior container image tag automatically.

```bash
#!/usr/bin/env bash
set -euo pipefail

TARGET_SHA="${1:?Usage: scripts/deploy/production.sh <git-sha>}"

if [[ ! "${TARGET_SHA}" =~ ^[0-9a-f]{40}$ ]]; then
  echo "error: expected full 40-character commit SHA, got '${TARGET_SHA}'" >&2
  exit 1
fi

PROTECTED_PATHS=(".env" "docker-compose.override.yml" "edge" "data")
RELEASE_ROOT="/srv/app/releases/${TARGET_SHA}"
SHARED_ROOT="/srv/app/shared"

ssh "${DEPLOY_HOST}" bash -s -- "${RELEASE_ROOT}" "${SHARED_ROOT}" "${PROTECTED_PATHS[@]}" <<'EOF'
set -euo pipefail
RELEASE_DIR="$1"
SHARED_DIR="$2"
shift 2

for item in "$@"; do
  if [[ ! -e "${SHARED_DIR}/${item}" ]]; then
    echo "error: required shared path '${SHARED_DIR}/${item}' is missing; aborting deploy" >&2
    exit 1
  fi
done

mkdir -p "${RELEASE_DIR}"
EOF
```

Verifying the presence of every protected path under `SHARED_DIR` before unpacking ensures a misconfigured host fails closed before touching running containers.

## Auditing Built Exports as Real Visitors Experience Them

Static sites benefit from the same artifact-first mindset. When Next.js exports `manic.agency` into `out/`, passing `tsc --noEmit` and `next build` does not guarantee that every route renders legibly across viewports or with JavaScript disabled. In `pr-checks.yml`, after `next build` completes, CI boots a minimal static HTTP server matching GitHub Pages path resolution (`/projects` -> `projects.html`, directory -> `index.html`, unknown -> `404.html` with HTTP `404`) and runs three automated sweeps against `out/`:

- **Metadata and structured data (`seo-export.test.mjs`):** Verifies that every exported HTML file carries exactly one canonical URL matching `og:url`, a unique title under `60` characters, a unique meta description between `50` and `160` characters, an existing raster social card image, valid `Organization` and `Article` JSON-LD with zero invented fields, and complete `/sitemap.xml` parity.
- **No-JS and pre-hydration legibility (`site-qa.mjs`):** Loads every route at `390 px` with JavaScript disabled and with `_next/static/chunks/**` aborted to confirm that no hero heading or article body starts trapped at `opacity: 0`, that every page renders exactly one `<h1>` on the first mobile screen, that no visible text renders below `14 px`, and that horizontal overflow stays at `0 px`.
- **Consent and network isolation (`playwright.consent.config.ts`):** Exercises the real consent bar, keyboard focus traversal, and vendor network interception against the served static export.

Treating the built artifact in CI as the single source of truth keeps workstation load near zero and makes production releases repeatable one-command operations.
