# Manic Agency // The Looking Glass

> Digital agency specializing in Web3, AI, AR/VR, and creative technology at manic.agency. Blog for thinkpieces, research, and mad writings with open submissions at manic.agency/blog.

> Open source Next.js site with advanced SEO and image optimization pipelines and static exports.

**Live Site**: [manic.agency](https://manic.agency) | **Repo**: [manicinc/manicinc](https://github.com/manicinc/manicinc)

## Table of Contents

- [Quick Start](#quick-start)
- [Git LFS Setup](#git-lfs-setup)
- [Package Scripts Reference](#package-scripts-reference)
- [Image Optimization](#image-optimization)
- [Development Workflow](#development-workflow)
- [Architecture](#architecture)
- [Content Management](#content-management)
- [Branding & Design System](#branding--design-system)
- [SEO & Performance Features](#seo--performance-features)
  - [Analytics Configuration](#analytics-configuration)
- [Build Optimization](#build-optimization)
- [Deployment Pipeline](#deployment-pipeline)
- [Contributing](#contributing)
- [Configuration Files](#configuration-files)

## Quick Start

```bash
git clone https://github.com/manicinc/manicinc.git
cd manicinc
npm install
npm run dev          # Includes LFS check + dev server
```

Visit [http://localhost:3000](http://localhost:3000)

## Git LFS Setup

This project uses **Git LFS (Large File Storage)** for managing images and large assets. All image files (PNG, JPG, WebP, etc.) are automatically tracked by LFS.

### Initial Setup

```bash
# Install Git LFS (if not already installed)
git lfs install

# Clone with LFS files
git clone https://github.com/manicinc/manicinc.git
cd manicinc
git lfs pull         # Download all LFS files
```

### LFS Commands

```bash
# Check LFS status and missing images
npm run lfs:check              # Comprehensive LFS + image status
npm run lfs:status             # Git LFS status only  
npm run lfs:pull               # Pull all LFS files
npm run images:find-missing    # Find missing images in markdown files
```

### How LFS Works Here

**Tracked File Types** (see `.gitattributes`):
- `*.png`, `*.jpg`, `*.jpeg`, `*.gif`, `*.webp`
- `*.mp4`, `*.mov` (videos)

**Workflow**:
1. Add image files normally: `git add public/assets/blog/my-image.png`
2. LFS automatically tracks them (due to `.gitattributes`)
3. Commit and push as usual: `git commit -m "Add image"`
4. Others pull with: `git lfs pull`

## Package Scripts Reference

### Development Scripts
```bash
npm run dev              # Standard dev server with hot reload
npm run dev:lfs          # Dev server with LFS check (use when needed)
npm run type-check       # TypeScript validation
npm run lint             # ESLint + auto-fix
```

### Build Scripts
```bash
npm run build            # Production build with auto image optimization
npm run build:lfs        # Production build with LFS pull + optimization
npm run build:static     # Static export for GitHub Pages
npm run build:static:lfs # Static export with LFS pull for deployment
npm run start            # Start production server
npm run start:static     # Test static build locally
```

### LFS & Image Management
```bash
npm run lfs:pull             # Pull all Git LFS files
npm run lfs:status           # Check Git LFS status
npm run lfs:check            # Comprehensive LFS + missing image check
npm run images:find-missing  # Find all missing images in markdown
npm run images:status        # Check image optimization status
npm run images:report        # View last optimization report
```

### Optimization Scripts
```bash
npm run optimize:images          # Interactive optimization (asks for each image)
npm run optimize:images:force    # Force re-optimize all images
npm run optimize:images:auto     # Non-interactive with auto-resize (used in build)
npm run optimize:images:preview  # Preview changes without modifying files
npm run optimize:images:resize   # Check and resize oversized images only
npm run optimize:images:safe     # Compress only, no resizing
npm run optimize:images:avif     # Generate AVIF versions for better compression
```

### Restore & Cleanup Scripts
```bash
npm run restore:images             # Quick restore all from local backup
npm run restore:images:external    # Restore all from external backup
npm run restore:images:interactive # Interactive restore menu
npm run clean                      # Clean build artifacts
npm run clean:images               # Remove optimization cache and logs
npm run clean:all                  # Full cleanup including Next.js cache
```

### Analysis & SEO
```bash
npm run analyze          # Bundle size analysis (requires ANALYZE=true)
```

## Image Optimization

The project includes an advanced image optimization system that automatically runs during builds, featuring parallel processing, smart resizing, and modern format generation.

### Automatic Optimization

Images are **automatically optimized** during `npm run build` with:
- **Smart Detection**: Skips already-optimized images (10x faster rebuilds)
- **Parallel Processing**: Uses multiple CPU cores for speed
- **Modern Formats**: Generates WebP versions, optionally AVIF
- **Intelligent Resizing**: Detects and resizes oversized images
- **Backup Safety**: Preserves originals in `public/_originals/` and `../../image-backups/`

### Build Integration

```bash
# Standard build (includes auto optimization)
npm run build

# What happens:
# 1. Runs optimize:images:auto (non-interactive)
# 2. Processes only new/changed images
# 3. Generates WebP versions
# 4. Shows optimization report
# 5. Continues with Next.js build
```

### Restoring Images

If you need to restore original images:

```bash
# Quick restore all images
npm run restore:images

# Interactive restore (choose specific files/directories)
npm run restore:images:interactive

# View what was changed
npm run images:status
```

## Development Workflow

### Typical Development Session

```bash
# Standard development (fast startup)
npm run dev

# With LFS check (only when working with images)  
npm run dev:lfs

# Check for issues
npm run type-check
npm run lint
npm run images:find-missing    # Check for missing images

# Before committing
npm run build                  # Test production build
npm run optimize:images:preview # Preview image optimizations
```

### Adding New Images

```bash
# Add image file (automatically tracked by LFS)
cp my-screenshot.png public/assets/blog/my-post/
git add public/assets/blog/my-post/my-screenshot.png
git commit -m "Add screenshot for blog post"
git push

# Images are automatically optimized during build
# To optimize manually:
npm run optimize:images
```

## Architecture

**Stack**: Next.js 14 + TypeScript + Tailwind + Framer Motion  
**Content**: Markdown with gray-matter frontmatter  
**SEO**: Dynamic metadata + structured data + auto-sitemaps  
**Analytics**: one consent bar (`@framerslab/analytics-consent`): a cookieless Plausible count by default; Google Analytics 4 and Microsoft Clarity only after a yes  
**Deployment**: GitHub Actions → GitHub Pages → Cloudflare CDN  

## Content Management

```
posts/                     # Blog content (outside src/)
├── research/             # Research articles
├── synthetic/            # AI-generated content
├── thinkpieces/          # Think pieces and essays
└── tutorials/            # Technical guides

projects/                  # Portfolio showcase (outside src/)
├── ai/                   # AI/ML projects
├── social/               # Social platforms  
└── tools/                # Developer tools
```

**Frontmatter Example**:
```yaml
---
title: "Project Title"
date: "2024-01-15"
category: "tools"
tags: ["nextjs", "typescript"]
featured: true
draft: false
---
```

## Branding & Design System

### Core Brand Colors

| Color | Hex Code | Usage | Role |
|-------|----------|-------|------|
| **Light Parchment** | `#fbf6ef` | Primary light background | Warm base |
| **Light Paper** | `#f5ede1` | Secondary light background | Paper texture |
| **Light Cream** | `#ede4d6` | Tertiary light background | Subtle accent |
| **Dark Ink** | `#3a2f25` | Primary text (light theme) | Rich sepia |
| **Light Sepia** | `#7a6d60` | Secondary text (light theme) | Muted sepia |
| **Dark Background** | `#22182b` | Primary dark background | Deep purple |
| **Mid Background** | `#402e46` | Secondary dark background | Medium purple |
| **Light Background** | `#5f4867` | Tertiary dark background | Light purple |
| **Pure White** | `#ffffff` | Text on dark theme | Crisp contrast |
| **Light Mid** | `#e8dce6` | Secondary dark text | Soft white |

### Accent Colors

| Color | Hex Code | Light Theme Use | Dark Theme Use |
|-------|----------|-----------------|----------------|
| **Burgundy** | `#b66880` → `#e85a88` | Primary accent | Brighter pink |
| **Sage** | `#7ea196` → `#7de8c9` | Secondary accent | Mint green |
| **Gold** | `#b88e62` → `#f4c892` | Highlight accent | Warm gold |
| **Rose** | `#d4bbc9` → `#d9c2d6` | Muted accent 1 | Soft lavender |
| **Blue** | `#b5c7d8` → `#b8c8d8` | Muted accent 2 | Powder blue |
| **Alert** | `#d07676` → `#ff7979` | Error/warning | Bright coral |

### Current Theme Implementation

The site uses a sophisticated dual-theme system with warm, editorial colors:

**Light Theme**:
- Background: `#fbf6ef` (warm parchment)
- Text: `#3a2f25` (dark sepia)
- Accent: `#b66880` (burgundy), `#7ea196` (sage), `#b88e62` (gold)

**Dark Theme**:
- Background: `#22182b` (deep purple)
- Text: `#ffffff` (pure white)
- Accent: `#e85a88` (pink), `#7de8c9` (mint), `#f4c892` (warm gold)

### Typography Stack

- **Display**: Lato (clean sans-serif)
- **Body**: Inter (system UI optimized)
- **Mono**: IBM Plex Mono (code)
- **Blog Headings**: Playfair Display (elegant serif)
- **Blog Body**: Merriweather (readable serif)
- **Script**: Dancing Script (decorative)

### Theme Variables

All colors are defined in `src/app/styles/theme.css` using CSS custom properties for easy customization:

```css
/* Light theme */
--bg-primary: #fbf6ef;
--text-primary: #4a3f35;
--accent-primary: #b66880;

/* Dark theme overrides */
html.dark {
  --bg-primary: #22182b;
  --text-primary: #ffffff;
  --accent-primary: #e85a88;
}
```

## SEO & Performance Features

✅ **Automated SEO**: Dynamic meta tags, OpenGraph, Twitter cards  
✅ **Structured Data**: JSON-LD for rich snippets  
✅ **Sitemap**: `src/app/sitemap.xml/route.ts`, with each page's last content change as lastmod
✅ **IndexNow**: after each deploy, new and changed pages are sent to api.indexnow.org (`scripts/indexnow-ping.mjs`)
✅ **Smart Image Optimization**: Parallel processing, automatic presets  
✅ **Modern Formats**: WebP + optional AVIF generation  
✅ **Card pictures**: home, project and blog cards load an 800 px WebP made after the build (`scripts/card-thumbnails.mjs`, `src/lib/thumbs.ts`)  
✅ **GitHub stats at build time**: project pages read stars, languages and contributors when the site is built (`src/lib/githubStats.ts`); visitors' browsers make no GitHub API calls  
✅ **Accessibility**: WCAG compliance, semantic HTML, one h1 per page, text at 14 px or more, light-theme text at 7:1 or better  
✅ **Browser checks in CI**: `tests/e2e/site-qa.mjs` walks every exported page at 390, 1440 and 2560 px, with JavaScript on and off, and uploads screenshots  
✅ **Analytics choices**: Reject all, Choose or Accept all on a first visit; Analytics choices in every footer; nothing but the cookieless count before a yes, and nothing at all under Global Privacy Control or Do Not Track. `tests/consent` runs the library's real-path suite in PR checks and before each deploy

### Optimization Summary (Performance + SEO)

The site recently received a comprehensive optimization pass focused on faster interaction, better crawlability, and richer search presentation.

- Performance
  - Inlined critical CSS for fast first paint
  - Reduced-motion support and animation gating
  - Shared IntersectionObserver to avoid many observers
  - Pages show their content at first paint and with JavaScript off: no body hidden until a script runs, `<style jsx>` rules server-rendered through `src/app/StyledJsxRegistry.tsx`, and animations that start from their final state
  - No `content-visibility`: its guessed sizes made sections and images jump as they scrolled into view
  - Next's own chunk splitting (a custom `splitChunks` loaded a stylesheet with a `<script>` tag)
  - Link prefetching on hover/visibility for instant nav
  - Service Worker for offline support and faster repeat visits
  - Font slimming (fewer webfonts, better fallbacks)
  - Tailwind purge coverage extended (`src/lib`, `posts/`, `projects/`) with safe-list for dynamic classes
  - Resource hints (dns-prefetch/preconnect) for external domains

- SEO
  - Robots updated to allow LLM crawlers (GPTBot, ChatGPT-User, Google-Extended)
  - Sitemap from `src/app/sitemap.xml/route.ts`: posts and projects dated by their frontmatter or last commit, other pages by the last commit to their files
  - Every page's title, description, canonical, og:url and social card come from `pageMetadata()` in `src/lib/pageMetadata.ts`
  - Removed project pages redirect to the closest live page (`scripts/export-redirects.mjs`, run after `next build`)
  - IndexNow key file in `public/`; the deploy sends new and changed pages after the new sitemap is live
  - Internal cross-linking: related projects on posts and related posts on projects
  - FAQ page added at `/faq` (+ JSON-LD FAQ schema)

- Structured Data (JSON‑LD)
  - Organization, WebSite (root): only facts the site states (no address, map position or hours)
  - Breadcrumb (posts, projects, list pages, team)
  - CreativeWork (project pages)
  - Article (blog posts)
  - FAQ (FAQ page)
  - HowTo (tutorial posts where relevant)
  - Review (testimonials/endorsements where relevant)
  - Event (announcements/webinars when needed)

### Structured Data Components (Usage)

Add these components where appropriate to emit JSON‑LD. They render only a `<script type="application/ld+json">` tag and do not affect layout.

```tsx
// Blog post page
import ArticleSchema from '@/components/SEO/ArticleSchema';
<ArticleSchema post={post} url={`/blog/${post.category}/${post.slug}`} />

// Project page
import ProjectSchema from '@/components/SEO/ProjectSchema';
<ProjectSchema project={project} />

// FAQ page
import FAQSchema from '@/components/SEO/FAQSchema';
<FAQSchema faqs={[{ question: 'Q?', answer: 'A.' }]} />

// Tutorials
import HowToSchema from '@/components/SEO/HowToSchema';
<HowToSchema name="How to Do X" description="..." steps={[{ name:'Step 1', text:'...' }]} />

// Reviews / Testimonials
import ReviewSchema from '@/components/SEO/ReviewSchema';
<ReviewSchema
  itemReviewed={{ type: 'Service', name: 'AI Development' }}
  reviews={[{ author: 'Name', reviewRating: 5, reviewBody: 'Great!' }]}
/>

// Events / Launches
import EventSchema from '@/components/SEO/EventSchema';
<EventSchema name="Launch" description="..." startDate="2025-12-01T17:00:00Z" />
```

### Sitemap & Robots

- Dynamic sitemap: `scripts/generateSitemap.js`
  - Runs automatically via `prebuild`
  - Manual run: `node scripts/generateSitemap.js`
- Robots: `public/robots.txt` explicitly allows LLM crawlers and includes the sitemap.

### Offline, Prefetching, and Navigation

- Service worker: `public/sw.js` (registered automatically in production)
- Offline fallback: `/offline`
- Link prefetching: automatic on hover/visibility for internal links

### Analytics Configuration

Analytics run behind one consent bar from the shared library `@framerslab/analytics-consent` (installed from GitHub Packages, pinned exact). Three purposes, each with its own switch:

| Purpose | Service | Runs |
| --- | --- | --- |
| Count visits without cookies | Plausible, the site's own copy of its tracker (`public/js/stats.js`) posting to the shared instance at analytics.manic.agency | By default; off after Reject all, its switch, or a privacy signal |
| Measure how the site is used | Google Analytics 4 | Only after a yes |
| Record how pages are used | Microsoft Clarity (text masked) | Only after a yes |

- `src/lib/analytics/settings.ts` holds the paths, the configuration and every word the bar, the footer line and the privacy page's choices show. The words' hashes come from `tests/consent/words.spec.ts` in CI.
- `src/lib/analytics/site.ts` reads the ids at build time (the site is a static export). The root layout writes the library's bootstrap into `<head>` and mounts the bar; the footer carries **Analytics choices**, a plain link to the switches on `/privacy#analytics-choices`.
- Events go through the library's `track(name, properties)`, which sends to each service only under its purpose's answer. Never put a name, an email or anything a visitor typed in an event.

#### Environment Setup

Repository **variables** (Settings > Secrets and variables > Actions > Variables), public identifiers that end up in the pages:

```
MANIC_PLAUSIBLE_DOMAIN=manic.agency
MANIC_GA4_ID=G-XXXXXXXXXX
MANIC_CLARITY_ID=your_clarity_project_id
```

A build without them runs no analytics and shows no bar.

Repository **secrets**:

```
# Installs @framerslab/analytics-consent from GitHub Packages (a token with read:packages)
NODE_AUTH_TOKEN=...

# Contact Form (Web3Forms - Free)
NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY=your_web3forms_access_key

# Newsletter (EmailOctopus)
NEXT_PUBLIC_EMAILOCTOPUS_FORM_ID=your_emailoctopus_form_id
```

## Service Setup Instructions:

### Web3Forms (Contact Form)
1. Go to [web3forms.com](https://web3forms.com)
2. Enter your email → Get instant access key
3. Add `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` to GitHub Secrets

### EmailOctopus (Newsletter)

1. In EmailOctopus, open the list's embedded form and copy its form ID (the `<id>` in `https://eocampaign1.com/form/<id>.js`).
2. Add `NEXT_PUBLIC_EMAILOCTOPUS_FORM_ID` to GitHub Secrets.

EmailOctopus holds the subscriber list and sends the confirmation mail, the campaigns and their unsubscribe links. The site sends no mail itself: it is a static export, so it has no API routes.

**For Local Development:**
No setup required! Forms will show graceful fallback messages if environment variables are missing.
Just run `npm run dev` and the app handles missing values automatically.

#### Getting Your Analytics IDs

- **Plausible**: the site is a row on the shared Community Edition instance (analytics.manic.agency); the variable is the domain it counts under.
- **Google Analytics**: the GA4 property's measurement id (`G-XXXXXXXXXX`). Google signals off, data retention two months.
- **Microsoft Clarity**: the project id from the project's address (`/projects/view/<id>/`). Masking Strict.

#### Usage

```typescript
import { track } from '@framerslab/analytics-consent';

// Sent to each service only under its purpose's answer; plain words and numbers only.
track('contact_form_submit', { has_company: 1 });
```

### Newsletter System

`NewsletterSection` renders the newsletter block and mounts the EmailOctopus embed (`EmailOctopusForm`) when `NEXT_PUBLIC_EMAILOCTOPUS_FORM_ID` is set.

```typescript
import NewsletterSection from '@/components/NewsletterSection';

// For main pages
<NewsletterSection variant="main" background="accent" />

// For blog pages
<NewsletterSection variant="blog" background="default" />
```

Sign-up, double opt-in, unsubscribe links and the postal address in each campaign's footer are EmailOctopus settings on the list, not code in this repository.

### Other Configuration

```typescript
// src/app/open-source/OpenSourcePageClient.tsx
const GITHUB_USERNAME = 'manicinc';           // Change to your GitHub username
const GITHUB_SPONSOR_URL = `https://github.com/sponsors/${GITHUB_USERNAME}`;
const TWITTER_HANDLE = "manicagency";         // Optional: X/Twitter handle
const BUYMEACOFFEE_USERNAME = null;           // Optional: Buy Me a Coffee username
```

## Contributing

**Content**: Add `.md` files to `src/posts/` with proper frontmatter  
**Images**: Add to `public/assets/`, automatically optimized on build  

See [contribution guide](https://manic.agency/blog/tutorials/contribute) for detailed guidelines.

------------------------------

Built by manic.agency