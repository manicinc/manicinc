// Browser checks on the built static export, served the way GitHub Pages
// serves it (/projects -> projects.html, unknown paths -> 404.html, 404).
//
// What it checks, on every exported route:
//   - with JavaScript off, and before the app's scripts run, the page shows
//     its content (no hide-until-hydration);
//   - one h1 per page, and it is on the first screen of a 390 px phone;
//   - no text under 14 px (rendered size, so SVG text counts as drawn);
//   - nothing cut off at the right edge of a 390 px screen;
//   - no uncaught script error, no stylesheet loaded as a script, no
//     same-origin request that fails;
// and on a few pages: text never stays blurred or faded once on screen, the
// projects page's featured picture has a real height, wide screens use the
// width, the footer does not overlap itself, no popup covers a post while it
// is read, code blocks keep their line breaks, and a project page does not
// shift while it loads.
//
// Screenshots of every route land in QA_SHOTS_DIR (JPEG) for the pull request.
//
// CI: node tests/e2e/site-qa.mjs   (after `next build`; PLAYWRIGHT_PREFIX names
// a folder whose node_modules holds playwright-core; CHROME_PATH a Chrome.)
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const outDir = join(root, 'out');
const shotsDir = process.env.QA_SHOTS_DIR || join(root, 'qa-shots');
const prefix = process.env.PLAYWRIGHT_PREFIX || root;
const { chromium } = createRequire(join(prefix, 'noop.js'))('playwright-core');
const chromePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain',
  '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4',
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  if (clean.includes('..')) return null;
  const base = join(outDir, clean);
  const candidates = clean.endsWith('/') ? [join(base, 'index.html')] : [base, `${base}.html`, join(base, 'index.html')];
  for (const c of candidates) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}

function startServer() {
  const server = createServer((req, res) => {
    const file = resolveFile(req.url || '/');
    if (!file) {
      res.writeHead(404, { 'content-type': TYPES['.html'] });
      res.end(existsSync(join(outDir, '404.html')) ? readFileSync(join(outDir, '404.html')) : 'not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function exportedRoutes() {
  const routes = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) { if (name !== '_next' && name !== 'assets') walk(full); continue; }
      if (!name.endsWith('.html')) continue;
      const rel = relative(outDir, full).replace(/\\/g, '/').replace(/\.html$/, '').replace(/(^|\/)index$/, '');
      if (['404', '_not-found'].includes(rel)) continue;
      if (/http-equiv="refresh"/i.test(readFileSync(full, 'utf8'))) continue; // redirect pages for removed projects
      routes.push('/' + rel);
    }
  };
  walk(outDir);
  // One tag page stands for all of them.
  const tags = routes.filter((r) => r.startsWith('/tags/')).sort();
  const list = routes.filter((r) => !r.startsWith('/tags/')).concat(tags.slice(0, 1)).sort();
  list.push('/this-page-does-not-exist');
  return [...new Set(list)];
}

const slug = (r) => (r === '/' ? 'home' : r.slice(1).replace(/[^a-z0-9-]+/gi, '_'));

// Runs in the page. Shared helpers for the checks below.
const PAGE_HELPERS = `
window.__qa = (() => {
  const effOpacity = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || '1'); return o; };
  const blurOf = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const f = getComputedStyle(e).filter; const m = f && f.match(/blur\\(([0-9.]+)px\\)/); if (m && parseFloat(m[1]) > 0.3) return parseFloat(m[1]); } return 0; };
  const shown = (el) => { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width >= 3 && r.height >= 3; };
  const srOnly = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.position === 'absolute' && (s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)' || (parseFloat(s.width) <= 1 && parseFloat(s.height) <= 1))) return true; } return false; };
  const textEls = (scope) => {
    const out = new Set(); const tw = document.createTreeWalker(scope || document.body, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) { const t = tw.currentNode; if (t.textContent.trim().length < 2) continue; const el = t.parentElement; if (!el || el.closest('script,style,noscript,template')) continue; out.add(el); }
    return [...out].filter((el) => shown(el) && !srOnly(el) && !el.closest('[aria-hidden="true"]'));
  };
  const renderedPx = (el) => { const px = parseFloat(getComputedStyle(el).fontSize); if (el instanceof SVGElement && el.getScreenCTM) { const m = el.getScreenCTM(); if (m) return px * Math.hypot(m.a, m.b); } return px; };
  const label = (el) => (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 50);
  const scrollableX = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth) return true; } return false; };
  return { effOpacity, blurOf, shown, textEls, renderedPx, label, scrollableX };
})();
`;

const failures = [];
const fail = (route, mode, msg) => failures.push(`${mode} ${route}: ${msg}`);

async function snap(page, route, mode, opts = {}) {
  const dir = join(shotsDir, mode); mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${slug(route)}${opts.suffix || ''}.jpg`), type: 'jpeg', quality: 60, fullPage: !!opts.full, timeout: 30000 })
    .catch((e) => fail(route, mode, `screenshot failed: ${String(e.message).slice(0, 100)}`));
}

async function slowScroll(page, check) {
  const vh = await page.evaluate(() => innerHeight);
  // The height is read again at every step: pictures arriving can lengthen the page.
  for (let y = 0; y < (await page.evaluate(() => document.documentElement.scrollHeight)); y += Math.round(vh * 0.6)) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(900);
    if (check) await check();
  }
}

async function run() {
  if (!existsSync(outDir)) throw new Error('out/ is missing: run next build first');
  const server = await startServer();
  const base = process.env.QA_BASE_URL || `http://127.0.0.1:${server.address().port}`;
  const routes = exportedRoutes();
  const posts = routes.filter((r) => /^\/blog\/[^/]+\/[^/]+$/.test(r));
  const projectPages = routes.filter((r) => /^\/projects\/[^/]+\/[^/]+$/.test(r));
  console.log(`${routes.length} routes on ${base}`);
  const browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const report = {};

  async function visit(ctx, route, mode, fn) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`uncaught: ${String(e.message).slice(0, 160)}`));
    page.on('console', (m) => { if (m.type() === 'error' && /SyntaxError|Minified React error|Hydration/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 160)}`); });
    // Project pages and Open Source carry their GitHub stats in the HTML: no visitor's browser calls the API.
    page.on('request', (r) => {
      if (/^https:\/\/api\.github\.com\//.test(r.url()) && /^(\/open-source|\/projects\/[^/]+\/[^/]+)$/.test(route)) errors.push(`the browser called ${r.url().slice(0, 80)}`);
    });
    page.on('requestfailed', (r) => {
      const u = new URL(r.url());
      const why = r.failure()?.errorText || 'no answer';
      // With JavaScript off the browser refuses script fetches itself (reported as csp).
      const scriptsOff = mode.startsWith('nojs') && r.resourceType() === 'script';
      if (u.origin === new URL(base).origin && !/ERR_ABORTED/.test(why) && !scriptsOff) errors.push(`request failed ${u.pathname} (${why})`);
    });
    page.on('response', (r) => {
      const u = new URL(r.url());
      if (u.origin === new URL(base).origin && r.status() >= 400 && !(r.request().resourceType() === 'document' && route === '/this-page-does-not-exist')) errors.push(`${r.status()} ${u.pathname}`);
    });
    try {
      await page.goto(base + route, { waitUntil: 'load', timeout: 45000 });
      await page.waitForTimeout(mode.startsWith('nojs') ? 200 : 1200);
      if (mode.startsWith('js')) {
        await page.evaluate(PAGE_HELPERS);
        // The consent bar is answered first (its own checks live with it); the
        // layout checks below are about the page under it.
        const no = page.getByRole('button', { name: /^(reject all|essential only)$/i }).first();
        if (await no.isVisible().catch(() => false)) { await no.click().catch(() => {}); await page.waitForTimeout(300); }
      }
      await fn(page, errors);
      await page.waitForLoadState('networkidle', { timeout: 1500 }).catch(() => {}); // late requests count too
      if (!mode.startsWith('prehydration')) for (const e of [...new Set(errors)]) fail(route, mode, e);
    } catch (e) {
      fail(route, mode, `did not finish: ${String(e.message).slice(0, 160)}`);
    } finally {
      await page.close();
    }
  }

  // 1. Before scripts: with JavaScript off, and with JavaScript on but the
  //    app's bundles never arriving (the moment before hydration), every route
  //    shows its content. With JavaScript off nothing can reveal text later, so
  //    no text anywhere may start hidden or faded; before hydration, none on
  //    the first screen.
  const measureHidden = (firstScreenOnly) => {
    const body = getComputedStyle(document.body).opacity;
    const main = document.querySelector('main') || document.body;
    let chars = 0; const faded = []; const seen = new Set();
    const tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) {
      const txt = tw.currentNode.textContent.trim(); const el = tw.currentNode.parentElement;
      if (!el || txt.length < 2 || el.closest('script,style,noscript,[aria-hidden="true"]')) continue;
      const rect = el.getBoundingClientRect(); if (rect.width < 3 || rect.height < 3) continue;
      if (firstScreenOnly && rect.top + scrollY > innerHeight) continue;
      let o = 1; let gone = false;
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') { gone = true; break; } o *= parseFloat(s.opacity || '1'); }
      if (gone) continue;
      if (o > 0.5) chars += txt.length;
      else if (o < 0.35 && !seen.has(el)) { seen.add(el); faded.push(`"${txt.replace(/\s+/g, ' ').slice(0, 40)}" at opacity ${o.toFixed(2)}`); }
    }
    return { body, chars, faded };
  };
  for (const mode of ['nojs-390', 'prehydration-390']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: mode !== 'nojs-390' });
    if (mode === 'prehydration-390') await ctx.route('**/_next/static/chunks/**', (r) => r.abort());
    for (const route of routes) {
      await visit(ctx, route, mode, async (page, errors) => {
        const r = await page.evaluate(measureHidden, mode === 'prehydration-390').catch(() => ({ body: 'n/a', chars: 0, faded: [] }));
        if (parseFloat(r.body) < 1) fail(route, mode, `body opacity ${r.body}`);
        if (r.chars < 80) fail(route, mode, `only ${r.chars} characters of visible text in main`);
        if (r.faded.length) fail(route, mode, `${r.faded.length} text runs start hidden, e.g. ${r.faded.slice(0, 4).join('; ')}`);
        if (mode === 'nojs-390') await snap(page, route, mode);
      });
    }
    await ctx.close();
  }

  // 2. JavaScript on: 390 and 1440 on every route, 2560 on the wide-layout pages.
  const wide = ['/', '/projects', '/blog', posts[0], projectPages[0], '/open-source', '/team'].filter(Boolean);
  for (const [w, h] of [[390, 844], [1440, 900], [2560, 1440]]) {
    const mode = `js-${w}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => {
      window.__cls = 0;
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
    });
    for (const route of w === 2560 ? wide : routes) {
      await visit(ctx, route, mode, async (page) => {
        const m = await page.evaluate((vw) => {
          const q = window.__qa;
          const small = [];
          const cut = [];
          for (const el of q.textEls(document.body)) {
            if (q.effOpacity(el) < 0.05) continue;
            const px = q.renderedPx(el);
            if (px < 13.95) small.push(`${px.toFixed(1)}px "${q.label(el)}"`);
            const r = el.getBoundingClientRect();
            if (r.left < vw - 1 && r.right > vw + 1 && !q.scrollableX(el) && !el.closest('.embla,[aria-roledescription="carousel"]')) cut.push(`"${q.label(el)}" runs to ${Math.round(r.right)}px`);
          }
          const h1s = [...document.querySelectorAll('h1')].filter((h) => q.shown(h) && h.getAttribute('aria-level') === null && h.getAttribute('role') === null);
          const h1Top = h1s[0] ? h1s[0].getBoundingClientRect().top + scrollY : null;
          const cssScripts = [...document.querySelectorAll('script[src]')].filter((s) => /\.css(\?|$)/.test(s.getAttribute('src'))).length;
          return { small, cut, h1Count: h1s.length, h1Top, sideways: document.documentElement.scrollWidth - vw, cssScripts };
        }, w);
        report[`${mode} ${route}`] = { small: m.small.length, cut: m.cut.length, h1: m.h1Count };
        if (route !== '/this-page-does-not-exist') {
          if (m.h1Count !== 1) fail(route, mode, `${m.h1Count} h1 elements (want 1)`);
          if (w === 390 && m.h1Count >= 1 && m.h1Top > 844) fail(route, mode, `the h1 starts at ${Math.round(m.h1Top)}px, below the first screen`);
        }
        if (m.small.length) fail(route, mode, `${m.small.length} text runs under 14px, e.g. ${m.small.slice(0, 4).join('; ')}`);
        if (w === 390 && m.cut.length) fail(route, mode, `text cut at the right edge: ${m.cut.slice(0, 3).join('; ')}`);
        if (w === 390 && m.sideways > 1) fail(route, mode, `page scrolls sideways by ${m.sideways}px`);
        if (m.cssScripts) fail(route, mode, `${m.cssScripts} stylesheet(s) loaded with a script tag`);
        await snap(page, route, mode);
        if (w !== 1440 && ['/', '/projects', '/blog', posts[0], projectPages[0]].includes(route)) await snap(page, route, mode, { full: true, suffix: '-full' });
      });
    }
    await ctx.close();
  }

  // 3. Page-specific checks.
  const ctx390 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const ctx1440 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ctx2560 = await browser.newContext({ viewport: { width: 2560, height: 1440 } });
  for (const c of [ctx390, ctx1440, ctx2560]) {
    await c.addInitScript(() => {
      window.__cls = 0;
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
    });
  }

  // Text that has scrolled into view is sharp and not faded.
  for (const [ctx, mode] of [[ctx390, 'js-390'], [ctx1440, 'js-1440']]) {
    for (const route of ['/', '/projects', posts[0]].filter(Boolean)) {
      await visit(ctx, route, mode, async (page) => {
        const bad = new Set();
        await slowScroll(page, async () => {
          const found = await page.evaluate(() => {
            const q = window.__qa; const out = [];
            for (const el of q.textEls(document.querySelector('main') || document.body)) {
              const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
              const blur = q.blurOf(el); const op = q.effOpacity(el);
              if (blur) out.push(`blurred ${blur}px "${q.label(el)}"`); else if (op < 0.5) out.push(`faded to ${op.toFixed(2)} "${q.label(el)}"`);
            }
            return out;
          });
          found.forEach((f) => bad.add(f));
        });
        if (bad.size) fail(route, `${mode}-scrolled`, `${bad.size} text runs blurred or faded on screen, e.g. ${[...bad].slice(0, 4).join('; ')}`);
      });
    }
  }

  // The featured project's picture is drawn.
  for (const [ctx, mode] of [[ctx390, 'js-390'], [ctx1440, 'js-1440']]) {
    await visit(ctx, '/projects', mode, async (page) => {
      const hgt = await page.evaluate(() => { const m = document.querySelector('.media-preview'); return m ? m.getBoundingClientRect().height : -1; });
      if (hgt === -1) fail('/projects', mode, 'no featured picture box');
      else if (hgt < 120) fail('/projects', mode, `the featured picture box is ${Math.round(hgt)}px tall`);
    });
  }

  // Wide screens use the width; cards sit upright inside a column.
  await visit(ctx2560, '/projects', 'js-2560', async (page) => {
    const span = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('main a[href^="/projects/"]')].filter((a) => a.closest('[class*="grid" i]') && a.getBoundingClientRect().width > 150);
      if (!cards.length) return null; const rs = cards.map((a) => a.getBoundingClientRect());
      return Math.max(...rs.map((r) => r.right)) - Math.min(...rs.map((r) => r.left));
    });
    if (span !== null && span < 1300) fail('/projects', 'js-2560', `the project grid spans ${Math.round(span)}px of a 2560px screen`);
  });
  await visit(ctx2560, '/', 'js-2560', async (page) => {
    const r = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.featured-item-wrapper')]; if (!cards.length) return null;
      const rs = cards.map((c) => c.getBoundingClientRect());
      const tilted = cards.filter((c) => { const t = getComputedStyle(c).transform; if (!t || t === 'none') return false; const m = new DOMMatrix(t); return Math.abs(m.b) > 0.001; }).length;
      // The source the browser chose (currentSrc), so a srcset or <picture> cannot slip a full-size file in.
      const srcs = [...document.querySelectorAll('.featured-item-wrapper img')].map((i) => { try { return new URL(i.currentSrc || i.src).pathname; } catch { return ''; } });
      const full = srcs.filter((src) => !src || (!/\.svg(\?|$)/i.test(src) && !src.startsWith('/thumbs/')));
      return { left: Math.min(...rs.map((x) => x.left)), right: Math.max(...rs.map((x) => x.right)), tilted, full };
    });
    if (!r) fail('/', 'js-2560', 'no latest cards');
    else if (r.full.length) fail('/', 'js-2560', `${r.full.length} latest cards have no picture or load the full-size one, e.g. "${r.full[0]}"`);
    if (r && (r.left < 40 || r.right > 2520 || r.right - r.left > 1700)) fail('/', 'js-2560', `the latest cards span ${Math.round(r.left)}-${Math.round(r.right)}px`);
    if (r && r.tilted) fail('/', 'js-2560', `${r.tilted} latest cards are drawn tilted`);
  });
  if (posts[0]) {
    await visit(ctx2560, posts[0], 'js-2560', async (page) => {
      const gap = await page.evaluate(() => {
        const toc = [...document.querySelectorAll('.blog-sidebar, aside, nav')].find((e) => e.querySelector('.toc-list') && window.__qa.shown(e));
        const art = document.querySelector('article');
        if (!toc || !art) return null; return art.getBoundingClientRect().left - toc.getBoundingClientRect().right;
      });
      if (gap !== null && gap > 160) fail(posts[0], 'js-2560', `${Math.round(gap)}px gap between the contents list and the article`);
    });
  }

  // The footer's text does not overlap at 390.
  await visit(ctx390, '/projects', 'js-390', async (page) => {
    const overlaps = await page.evaluate(() => {
      const q = window.__qa; const f = document.querySelector('footer.site-footer') || document.querySelector('footer'); if (!f) return [];
      const els = q.textEls(f).filter((el) => q.effOpacity(el) > 0.2); const out = [];
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const a = els[i], b = els[j]; if (a.contains(b) || b.contains(a)) continue;
        const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
        const x = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left); const y = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
        if (x > 4 && y > 4) out.push(`"${q.label(a)}" over "${q.label(b)}"`);
      }
      return out;
    });
    if (overlaps.length) fail('/projects', 'js-390', `footer text overlaps: ${overlaps.slice(0, 3).join('; ')}`);
  });

  // No popup covers a post while it is read, scrolling down never jumps back up,
  // and the desktop contents sidebar never collides with the header or footer.
  if (posts[0]) {
    await visit(ctx390, posts[0], 'js-390', async (page) => {
      let maxSeen = 0;
      let jumpedBack = null;
      const totalH = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight));
      for (const ratio of [0.25, 0.5, 0.75, 0.92]) {
        const targetY = Math.round(totalH * ratio);
        await page.evaluate((yy) => window.scrollTo(0, yy), targetY);
        await page.waitForTimeout(ratio >= 0.9 ? 3500 : 700);
        const { curY, currentMax } = await page.evaluate(() => ({
          curY: window.scrollY,
          currentMax: Math.max(0, document.documentElement.scrollHeight - innerHeight),
        }));
        const expectedFloor = Math.max(maxSeen, Math.min(targetY, currentMax));
        if (curY + 8 < expectedFloor && !jumpedBack) {
          jumpedBack = `scrollY settled at ${Math.round(curY)}px below expected ${Math.round(expectedFloor)}px at ${Math.round(ratio * 100)}% scroll`;
        }
        if (curY > maxSeen) maxSeen = curY;
      }
      if (jumpedBack) fail(posts[0], 'js-390', jumpedBack);
      const cover = await page.evaluate(() => {
        let worst = 0; let what = '';
        for (const el of document.querySelectorAll('body *')) {
          const s = getComputedStyle(el); if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.1) continue;
          if (el.closest('header, nav')) continue;
          if (/cookie|consent|analytics/i.test(el.textContent || '')) continue; // the consent bar has its own checks
          const r = el.getBoundingClientRect(); const area = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
          const share = area / (innerWidth * innerHeight); if (share > worst && (el.textContent || '').trim()) { worst = share; what = (el.textContent || '').trim().slice(0, 40); }
        }
        return { worst, what };
      });
      if (cover.worst > 0.2) fail(posts[0], 'js-390', `a fixed panel covers ${Math.round(cover.worst * 100)}% of the screen near post bottom ("${cover.what}")`);
      await snap(page, posts[0], 'js-390', { suffix: '-midread' });
    });

    await visit(ctx1440, posts[0], 'js-1440', async (page) => {
      const topOverlap = await page.evaluate(() => {
        const nav = document.querySelector('body > div nav, nav');
        const sb = document.querySelector('.blog-sidebar');
        if (!nav || !sb || !window.__qa.shown(sb)) return 0;
        return Math.round(nav.getBoundingClientRect().bottom - sb.getBoundingClientRect().top);
      });
      if (topOverlap > 1) fail(posts[0], 'js-1440', `blog sidebar overlaps top nav by ${topOverlap}px`);

      // Scroll partway down and verify active TOC link advances beyond #post-content-top without yanking scroll back
      const midTarget = await page.evaluate(() => Math.round(Math.max(0, document.documentElement.scrollHeight - innerHeight) * 0.55));
      await page.evaluate((y) => window.scrollTo(0, y), midTarget);
      await page.waitForTimeout(450);
      const midState = await page.evaluate(() => {
        const hasSidebar = Boolean(document.querySelector('.blog-layout-container.has-sidebar'));
        const sb = document.querySelector('.blog-sidebar');
        const sbRect = sb && window.__qa.shown(sb) ? sb.getBoundingClientRect() : null;
        const active = document.querySelector('.blog-sidebar .toc-link.active');
        const tocCount = document.querySelectorAll('.blog-sidebar .toc-link').length;
        return {
          y: window.scrollY,
          href: active ? active.getAttribute('href') : null,
          tocCount,
          hasSidebar,
          sbTop: sbRect ? Math.round(sbRect.top) : null,
          sbBottom: sbRect ? Math.round(sbRect.bottom) : null,
        };
      });
      if (midState.y + 8 < midTarget) fail(posts[0], 'js-1440', `desktop blog scroll settled at ${Math.round(midState.y)}px below ${midTarget}px`);
      if (midState.hasSidebar && (midState.sbTop === null || midState.sbTop < 40 || midState.sbTop > 100 || (midState.sbBottom ?? 0) < 400)) {
        fail(posts[0], 'js-1440', `desktop left sidebar missing or failed to stay sticky at 55% article scroll (top=${midState.sbTop}px, bottom=${midState.sbBottom}px)`);
      }
      if (midState.tocCount > 1 && (!midState.href || midState.href === '#post-content-top')) {
        fail(posts[0], 'js-1440', `desktop left sidebar TOC active link failed to advance (${midState.href || 'null'}) at 55% article scroll`);
      }

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(800);
      const footerOverlap = await page.evaluate(() => {
        const footer = document.querySelector('footer.site-footer');
        const sb = document.querySelector('.blog-sidebar');
        if (!footer || !sb || !window.__qa.shown(sb)) return 0;
        return Math.round(sb.getBoundingClientRect().bottom - footer.getBoundingClientRect().top);
      });
      if (footerOverlap > 1) fail(posts[0], 'js-1440', `blog sidebar overlaps footer by ${footerOverlap}px`);
    });
  }

  // Open Source page: zero layout shift from build-time snapshot, L/R arrows on overflowing filter rail, and strictly Manic Agency LLC repos only.
  for (const [ctx, mode] of [[ctx390, 'js-390'], [ctx1440, 'js-1440']]) {
    await visit(ctx, '/open-source', mode, async (page) => {
      await page.waitForTimeout(1500);
      const osCheck = await page.evaluate(() => {
        const cls = window.__cls || 0;
        const rail = document.querySelector('[role="toolbar"][aria-label*="Filter" i]');
        const leftBtn = document.querySelector('button[aria-label*="Scroll filter pills left" i]');
        const rightBtn = document.querySelector('button[aria-label*="Scroll filter pills right" i]');
        const overflows = rail ? rail.scrollWidth > rail.clientWidth + 2 : false;
        const hasFramersRepoLink = [...document.querySelectorAll('a[href]')].some((a) =>
          /github\.com\/framerslab/i.test(a.getAttribute('href') || ''),
        );
        const cards = document.querySelectorAll('article').length;
        return { cls, overflows, hasArrows: !!(leftBtn && rightBtn), hasFramersRepoLink, cards };
      });
      if (osCheck.cls > 0.05) fail('/open-source', mode, `layout shift ${osCheck.cls.toFixed(3)} while loading (want 0.05 or less)`);
      if (osCheck.overflows && !osCheck.hasArrows) fail('/open-source', mode, 'filter pill rail overflows horizontally without Left/Right carousel arrows');
      if (osCheck.hasFramersRepoLink) fail('/open-source', mode, 'Open Source page must not list separate-entity Framers Lab repositories');
      if (osCheck.cards < 5) fail('/open-source', mode, `expected >= 5 Manic Agency package cards, found ${osCheck.cards}`);
    });
  }

  // Brand identity checks: /blog switches top nav & footer mark to The Looking Glass; homepage hero keeps Mania-Driven Development & quote console.
  for (const [ctx, mode] of [[ctx390, 'js-390'], [ctx1440, 'js-1440']]) {
    await visit(ctx, '/blog', mode, async (page) => {
      const blogBrand = await page.evaluate(() => {
        const nav = document.querySelector('nav');
        if (!nav) return { hasVisibleLookingGlassInNav: false, hasWordmark: false, hasTagline: false, clipped: true };
        const navRect = nav.getBoundingClientRect();
        const brandEl = nav.querySelector('[data-brand="looking-glass"]');
        const svgs = [...(brandEl || nav).querySelectorAll('svg')];
        const lgSvg = svgs.find((s) => /The Looking Glass/i.test(s.textContent || ''));
        const wordmarkEl = lgSvg
          ? [...lgSvg.querySelectorAll('text, tspan')].find((el) => /The Looking Glass/i.test(el.textContent || ''))
          : null;
        const taglineEl = brandEl
          ? [...brandEl.querySelectorAll('div, span')].find(
              (el) => /Read impossible things/i.test(el.innerText || '') && window.__qa.shown(el) && window.__qa.effOpacity(el) > 0.5,
            )
          : null;
        const brandRect = brandEl ? brandEl.getBoundingClientRect() : null;
        const taglineRect = taglineEl ? taglineEl.getBoundingClientRect() : null;
        return {
          hasVisibleLookingGlassInNav: Boolean(lgSvg && window.__qa.shown(lgSvg) && window.__qa.effOpacity(lgSvg) > 0.5),
          hasWordmark: Boolean(wordmarkEl && window.__qa.shown(wordmarkEl) && window.__qa.effOpacity(wordmarkEl) > 0.5),
          hasTagline: Boolean(taglineEl),
          clipped:
            !brandRect ||
            brandRect.bottom > navRect.bottom + 2 ||
            (taglineRect ? taglineRect.bottom > navRect.bottom + 2 : false),
        };
      });
      if (!blogBrand.hasVisibleLookingGlassInNav) fail('/blog', mode, 'top nav did not render a visible Looking Glass logo on /blog');
      if (!blogBrand.hasWordmark) fail('/blog', mode, 'top nav is missing "The Looking Glass" title on /blog');
      if (!blogBrand.hasTagline) fail('/blog', mode, 'top nav is missing "Read impossible things" tagline on /blog');
      if (blogBrand.clipped) fail('/blog', mode, 'Looking Glass masthead overflows below the nav bottom border');

      const tuningCollapsed = await page.evaluate(() => {
        const panel = document.querySelector('.filter-panel-container');
        const toggle = document.querySelector('.filter-panel-toggle');
        return {
          hasPanel: Boolean(panel),
          hasToggle: Boolean(toggle && window.__qa.shown(toggle)),
          height: panel ? panel.getBoundingClientRect().height : 0,
        };
      });
      if (!tuningCollapsed.hasPanel) fail('/blog', mode, 'blog Tuning panel (.filter-panel-container) is missing');
      if (!tuningCollapsed.hasToggle) fail('/blog', mode, 'blog Tuning toggle (.filter-panel-toggle) is missing or hidden');
      if (tuningCollapsed.height > 68) fail('/blog', mode, `collapsed Tuning bar is too tall (${Math.round(tuningCollapsed.height)}px, want <= 68px)`);

      if (tuningCollapsed.hasPanel && tuningCollapsed.hasToggle) {
        const toggleBtn = page.locator('.filter-panel-toggle').first();
        await toggleBtn.click();
        await page.waitForTimeout(350);
        const tuningExpanded = await page.evaluate(() => {
          const panel = document.querySelector('.filter-panel-container');
          const toggle = document.querySelector('.filter-panel-toggle');
          const content = document.getElementById('filter-panel-content');
          const rail = document.querySelector('.tag-rail-scroll');
          const arrows = document.querySelectorAll('.tag-rail-arrow').length;
          const contentVisible = Boolean(
            content &&
            window.__qa.shown(content) &&
            getComputedStyle(content).visibility !== 'hidden' &&
            content.getBoundingClientRect().height > 20,
          );
          return {
            expandedAttr: toggle ? toggle.getAttribute('aria-expanded') : null,
            contentVisible,
            height: panel ? panel.getBoundingClientRect().height : 0,
            hasRail: Boolean(rail),
            arrows,
          };
        });
        const maxExpanded = mode === 'js-1440' ? 210 : 320;
        if (tuningExpanded.expandedAttr !== 'true') fail('/blog', mode, `Tuning toggle aria-expanded did not become "true" (got ${tuningExpanded.expandedAttr})`);
        if (!tuningExpanded.contentVisible) fail('/blog', mode, 'Tuning controls (#filter-panel-content) did not become visible after clicking toggle');
        if (tuningExpanded.height > maxExpanded) fail('/blog', mode, `expanded Tuning panel is too tall (${Math.round(tuningExpanded.height)}px, want <= ${maxExpanded}px)`);
        if (tuningExpanded.hasRail && tuningExpanded.arrows < 2) fail('/blog', mode, 'blog Terms rail is missing Left/Right scroll arrows');
      }
    });
    await visit(ctx, '/', mode, async (page) => {
      const heroCheck = await page.evaluate(() => {
        const hero = document.getElementById('hero-section');
        const txt = hero ? (hero.innerText || '') : '';
        const wormhole = hero ? hero.querySelector('.wormhole-overlay') : null;
        const wormholeFilters = wormhole ? wormhole.querySelectorAll('filter').length : 0;
        const wormholeOpacity = wormhole ? parseFloat(getComputedStyle(wormhole).opacity || '0') : 0;
        return {
          hasMania: /Mania-Driven Development/i.test(txt),
          hasQuote: Boolean(hero && hero.querySelector('.quote-wrapper')),
          hasWormhole: Boolean(wormhole),
          wormholeFilters,
          wormholeOpacity,
        };
      });
      if (!heroCheck.hasMania) fail('/', mode, 'homepage hero is missing [ Mania-Driven Development ]');
      if (!heroCheck.hasQuote) fail('/', mode, 'homepage hero is missing interactive quote console');
      if (!heroCheck.hasWormhole) fail('/', mode, 'homepage hero is missing ambient wormhole overlay');
      if (heroCheck.wormholeFilters > 0) fail('/', mode, `homepage wormhole overlay should not use SVG <filter> nodes (found ${heroCheck.wormholeFilters})`);
      if (heroCheck.wormholeOpacity <= 0.05 || heroCheck.wormholeOpacity > 0.35) fail('/', mode, `homepage wormhole opacity ${heroCheck.wormholeOpacity} out of subtle overlay range (0.05-0.35)`);
    });
  }

  // Project pages: code keeps its line breaks, the contents list follows the
  // title on phones, and the page does not shift while it loads.
  for (const route of projectPages) {
    await visit(ctx390, route, 'js-390', async (page) => {
      const r = await page.evaluate(() => {
        const h1 = document.querySelector('h1'); const toc = document.querySelector('.toc-container');
        const codes = [...document.querySelectorAll('pre code')].map((c) => getComputedStyle(c).whiteSpace).filter((ws) => !/^pre/.test(ws));
        return { h1: h1 ? h1.getBoundingClientRect().top : null, toc: toc && window.__qa.shown(toc) ? toc.getBoundingClientRect().top : null, collapsed: codes.length };
      });
      if (r.toc !== null && r.h1 !== null && r.toc < r.h1) fail(route, 'js-390', 'the contents list sits above the title');
      if (r.collapsed) fail(route, 'js-390', `${r.collapsed} code blocks lose their line breaks (white-space is not pre)`);
    });
    await visit(ctx1440, route, 'js-1440', async (page) => {
      await page.waitForTimeout(2500);
      const cls = await page.evaluate(() => window.__cls);
      if (cls > 0.1) fail(route, 'js-1440', `layout shift ${cls.toFixed(3)} while loading (want 0.1 or less)`);
    });
  }

  // 4. Pull request pictures: the same framings the live site is captured with
  //    for "before", so the two can be compared side by side.
  const PICTURES = [
    { name: 'home-390-nojs', route: '/', w: 390, js: false },
    { name: 'home-390', route: '/', w: 390 },
    { name: 'home-390-cards', route: '/', w: 390, scrollTo: '.featured-items-area' },
    { name: 'home-2560-cards', route: '/', w: 2560, scrollTo: '.featured-items-area' },
    { name: 'projects-1440', route: '/projects', w: 1440, scrollTo: '.featured-projects-section' },
    { name: 'projects-2560-grid', route: '/projects', w: 2560, scrollTo: '.all-projects-section' },
    { name: 'domainhq-390', route: '/projects/ai/domainhq', w: 390 },
    { name: 'post-2560', route: '/blog/research/reddit-consenus-on-llm-seo', w: 2560 },
    { name: 'process-390', route: '/process', w: 390 },
    { name: 'team-390', route: '/team', w: 390 },
    { name: 'blog-1440', route: '/blog', w: 1440 },
    { name: 'privacy-390', route: '/privacy', w: 390, scrollY: 700 },
    { name: 'post-390-nojs', route: '/blog/research/reddit-consenus-on-llm-seo', w: 390, js: false },
  ];
  mkdirSync(join(shotsDir, 'pr-pictures'), { recursive: true });
  for (const pic of PICTURES) {
    if (!routes.includes(pic.route)) continue;
    const ctx = await browser.newContext({ viewport: { width: pic.w, height: pic.w <= 390 ? 844 : pic.w >= 2560 ? 1440 : 900 }, javaScriptEnabled: pic.js !== false });
    const page = await ctx.newPage();
    try {
      await page.goto(base + pic.route, { waitUntil: 'load', timeout: 45000 });
      await page.waitForTimeout(pic.js === false ? 500 : 2500);
      if (pic.js !== false) {
        const no = page.getByRole('button', { name: /^(reject all|essential only)$/i }).first();
        if (await no.isVisible().catch(() => false)) { await no.click().catch(() => {}); await page.waitForTimeout(400); }
        if (pic.scrollTo) { await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: 'start' }), pic.scrollTo); await page.waitForTimeout(1200); }
        if (pic.scrollY) { await page.evaluate((y) => window.scrollTo(0, y), pic.scrollY); await page.waitForTimeout(1200); }
      }
      await page.screenshot({ path: join(shotsDir, 'pr-pictures', `${pic.name}.jpg`), type: 'jpeg', quality: 62 });
    } catch (e) {
      console.log(`picture ${pic.name} not taken: ${String(e.message).slice(0, 100)}`);
    }
    await ctx.close();
  }

  for (const c of [ctx390, ctx1440, ctx2560]) await c.close();
  await browser.close();
  server.close();

  writeFileSync(join(shotsDir, 'report.json'), JSON.stringify({ failures, report }, null, 1));
  if (failures.length) {
    console.log(`\n${failures.length} problems:`);
    for (const f of failures) console.log(`- ${f}`);
    process.exit(1);
  }
  console.log('all browser checks passed');
}

mkdirSync(shotsDir, { recursive: true });
run().catch((e) => { console.error(e); process.exit(1); });
