// Search and sharing checks on the static export (out/), run after `next build`
// and scripts/export-redirects.mjs: every page has its own canonical and og:url,
// a title that names the site once, a description a search result can show, a
// social image sites can draw, and structured data with no invented facts; the
// sitemap lists real pages with real dates; robots.txt and the IndexNow key are
// in place; removed project pages send visitors on.
//
// CI: node --test tests/seo-export.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'out');
const SITE = 'https://manic.agency';
const skip = !existsSync(out) && process.env.REQUIRE_BUILD_MANIFEST !== '1' && 'no out/ export';

// &amp; last, so '&amp;lt;' stays '&lt;' (one level of unescaping).
const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (html, re) => { const m = html.match(re); return m ? decode(m[1]) : null; };

function pages() {
  const list = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) { if (name !== '_next' && name !== 'assets') walk(full); continue; }
      if (!name.endsWith('.html')) continue;
      const rel = relative(out, full).replace(/\\/g, '/').replace(/\.html$/, '');
      if (['404', '_not-found', 'offline'].includes(rel)) continue;
      const html = readFileSync(full, 'utf8');
      if (/http-equiv="refresh"/i.test(html)) continue; // redirect pages, checked below
      list.push({ route: rel === 'index' ? '/' : '/' + rel.replace(/\/index$/, ''), html });
    }
  };
  walk(out);
  return list;
}

const head = (html) => html.slice(0, html.indexOf('</head>') + 7);
const canonicalOf = (html) => [...head(html).matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => decode(m[1]));
const meta = (html, key) => attr(head(html), new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`));
const titleOf = (html) => attr(head(html), /<title>([^<]*)<\/title>/);
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const norm = (u) => (u || '').replace(/\/$/, '');

test('every page has one canonical, its own address, and og:url to match', { skip }, () => {
  const bad = [];
  for (const { route, html } of pages()) {
    const c = canonicalOf(html);
    const want = SITE + (route === '/' ? '' : route);
    if (c.length !== 1) bad.push(`${route}: ${c.length} canonical links`);
    else if (norm(c[0]) !== norm(want)) bad.push(`${route}: canonical ${c[0]}`);
    const og = meta(html, 'og:url');
    if (norm(og) !== norm(want)) bad.push(`${route}: og:url ${og}`);
  }
  assert.deepEqual(bad, []);
});

test('titles name the site once, fit 60 characters with the suffix, and differ page to page', { skip }, () => {
  const bad = []; const seen = new Map();
  for (const { route, html } of pages()) {
    const t = titleOf(html) || '';
    if (!t) bad.push(`${route}: no title`);
    if ((t.match(/Manic Agency/g) || []).length > 1) bad.push(`${route}: "${t}" names the site twice`);
    if (t.endsWith(' | Manic Agency') && t.length > 60) bad.push(`${route}: "${t}" is ${t.length} characters`);
    if (seen.has(t)) bad.push(`${route}: same title as ${seen.get(t)} ("${t}")`);
    seen.set(t, route);
  }
  assert.deepEqual(bad, []);
});

test('descriptions are 50 to 160 characters and differ page to page', { skip }, () => {
  const bad = []; const seen = new Map();
  for (const { route, html } of pages()) {
    const d = meta(html, 'description') || '';
    if (d.length < 50 || d.length > 160) bad.push(`${route}: description is ${d.length} characters`);
    if (seen.has(d)) bad.push(`${route}: same description as ${seen.get(d)}`);
    seen.set(d, route);
  }
  assert.deepEqual(bad, []);
});

test('social images are absolute, single-slash, and not SVG', { skip }, () => {
  const bad = [];
  for (const { route, html } of pages()) {
    for (const key of ['og:image', 'twitter:image']) {
      const img = meta(html, key);
      if (!img) { bad.push(`${route}: no ${key}`); continue; }
      let url;
      try { url = new URL(img); } catch { bad.push(`${route}: ${key} ${img} is not a URL`); continue; }
      if (url.protocol !== 'https:' || !url.hostname) bad.push(`${route}: ${key} ${img} is not an absolute https address`);
      if (/^https:\/\/[^/]+\/\//.test(img)) bad.push(`${route}: ${key} ${img} has a double slash`);
      if (/\.svg(\?|$)/i.test(img)) bad.push(`${route}: ${key} ${img} is SVG`);
      if (url.hostname === 'manic.agency' && !existsSync(join(out, decodeURIComponent(url.pathname)))) bad.push(`${route}: ${key} ${url.pathname} is not in the export`);
    }
  }
  assert.deepEqual(bad, []);
});

const REGISTERED_ADDRESS = {
  streetAddress: '2831 St Rose Parkway, Suite 200',
  addressLocality: 'Henderson',
  addressRegion: 'NV',
  postalCode: '89052',
  addressCountry: 'US',
};

test('structured data parses, appears once, and states no invented place, hours, logo or price', { skip }, () => {
  const bad = [];
  for (const { route, html } of pages()) {
    const blocks = jsonLd(html);
    let orgs = 0;
    const types = new Map();
    if (new Set(blocks).size !== blocks.length) bad.push(`${route}: the same JSON-LD block appears twice`);
    for (const raw of blocks) {
      let data;
      try { data = JSON.parse(raw); } catch { bad.push(`${route}: a JSON-LD block does not parse`); continue; }
      const text = JSON.stringify(data);
      if (data['@type'] === 'Organization') orgs++;
      const type = [].concat(data['@type']).join('/');
      if (types.has(type)) bad.push(`${route}: two ${type} blocks`);
      types.set(type, true);
      if (/"geo"|openingHours/.test(text)) bad.push(`${route}: a map position or hours (the studio states none)`);
      // The one address the studio states: its registered business address, as the contact page prints it.
      for (const [found] of text.matchAll(/\{[^{}]*"PostalAddress"[^{}]*\}/g)) {
        const { '@type': type, ...address } = JSON.parse(found);
        if (JSON.stringify(address) !== JSON.stringify(REGISTERED_ADDRESS)) bad.push(`${route}: an address that is not the registered one: ${found}`);
      }
      if ((text.match(/"address"/g) ?? []).length !== (text.match(/"PostalAddress"/g) ?? []).length) bad.push(`${route}: an address that is not a PostalAddress`);
      if (/"LocalBusiness"|"SoftwareApplication"|"price"/.test(text)) bad.push(`${route}: LocalBusiness, SoftwareApplication or a price`);
      for (const m of text.matchAll(/"https:\/\/manic\.agency(\/[^"#?]*\.(?:png|jpe?g|webp))"/g)) {
        if (!existsSync(join(out, m[1]))) bad.push(`${route}: ${m[1]} named in JSON-LD is not in the export`);
      }
    }
    if (orgs !== 1) bad.push(`${route}: ${orgs} Organization blocks`);
  }
  assert.deepEqual(bad, []);
});

test('list pages carry a breadcrumb trail', { skip }, () => {
  const byRoute = new Map(pages().map((p) => [p.route, p.html]));
  const bad = [];
  for (const route of ['/projects', '/blog', '/blog/research', '/projects/ai', '/team', '/open-source']) {
    const html = byRoute.get(route);
    if (!html) { bad.push(`${route}: not exported`); continue; }
    if (!jsonLd(html).some((b) => b.includes('"BreadcrumbList"'))) bad.push(`${route}: no BreadcrumbList`);
  }
  assert.deepEqual(bad, []);
});

test('the sitemap lists exported pages only, with dates that are not all the build time', { skip }, () => {
  const xml = readFileSync(join(out, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const mods = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
  assert.ok(locs.length > 10, 'sitemap has too few URLs');
  const missing = locs.filter((u) => {
    const path = u.replace(SITE, '').replace(/\/$/, '');
    return !existsSync(join(out, path === '' ? 'index.html' : `${path}.html`));
  });
  assert.deepEqual(missing, []);
  // Every indexable exported page is listed, except tag pages (thin lists of posts
  // the sitemap already names one by one) and pages marked noindex (/velvet).
  const listed = new Set(locs.map((u) => norm(u.replace(SITE, '')) || '/'));
  const omitted = pages()
    .filter((p) => !p.route.startsWith('/tags/') && !/<meta name="robots" content="noindex/i.test(p.html))
    .map((p) => p.route)
    .filter((r) => !listed.has(r));
  assert.deepEqual(omitted, []);
  assert.ok(listed.has('/about'), '/about missing from sitemap.xml');
  assert.ok(listed.has('/editorial-policy'), '/editorial-policy missing from sitemap.xml');
  assert.ok(!listed.has('/velvet'), '/velvet (noindex) must not appear in sitemap.xml');
  const now = Date.now() + 60_000;
  const badDates = mods.filter((d) => Number.isNaN(Date.parse(d)) || Date.parse(d) > now);
  assert.deepEqual(badDates, [], 'lastmod values that are not dates or lie in the future');
  assert.ok(new Set(mods).size > 1, 'every lastmod is the same moment');
});

test('robots.txt points at the sitemap and carries no Host line', { skip }, () => {
  const robots = readFileSync(join(out, 'robots.txt'), 'utf8');
  assert.match(robots, /^Sitemap: https:\/\/manic\.agency\/sitemap\.xml$/m);
  assert.doesNotMatch(robots, /^Host:/m);
});

function extractVisibleText(input) {
  const dropBlock = (src, tagName) => {
    const openNeedle = `<${tagName}`;
    const closeNeedle = `</${tagName}`;
    let cursor = 0;
    let acc = '';
    const lower = src.toLowerCase();
    while (cursor < src.length) {
      const start = lower.indexOf(openNeedle, cursor);
      if (start === -1) {
        acc += src.slice(cursor);
        break;
      }
      acc += src.slice(cursor, start) + ' ';
      const closeStart = lower.indexOf(closeNeedle, start + openNeedle.length);
      if (closeStart === -1) break;
      const closeEnd = lower.indexOf('>', closeStart + closeNeedle.length);
      if (closeEnd === -1) break;
      cursor = closeEnd + 1;
    }
    return acc;
  };

  let s = dropBlock(dropBlock(input, 'script'), 'style');

  // Remove HTML comments via index scanning (avoids regex tag-filter warnings)
  let noComments = '';
  let c = 0;
  while (c < s.length) {
    const start = s.indexOf('<!--', c);
    if (start === -1) {
      noComments += s.slice(c);
      break;
    }
    noComments += s.slice(c, start) + ' ';
    const end = s.indexOf('-->', start + 4);
    if (end === -1) break;
    c = end + 3;
  }

  // Strip remaining HTML tags via character scan
  let plain = '';
  let inTag = false;
  for (let i = 0; i < noComments.length; i++) {
    const ch = noComments[i];
    if (ch === '<') {
      inTag = true;
      plain += ' ';
    } else if (ch === '>') {
      inTag = false;
    } else if (!inTag) {
      plain += ch;
    }
  }
  return plain.replace(/\s+/g, ' ').trim();
}

function findAgentOsOwnershipViolations(text) {
  const issues = [];
  if (/agentos,\s*our\b|\bour\s+(?:open-source\s+)?(?:typescript\s+)?(?:gmi\s+)?agentos\b/i.test(text)) {
    issues.push('claims AgentOS as "our" runtime');
  }
  if (/manic\s+agency(?:'s|’s|\s+llc)?\s+(?:own\s+|proprietary\s+)?(?:open-source\s+)?agentos\b/i.test(text)) {
    issues.push('credits AgentOS directly to Manic Agency');
  }
  // Split sentences only on '. ' / '! ' / '? ' followed by whitespace or end-of-string so dotted product names
  // like AIWars.TV, AIWars.News, DomainHQ.ai, and Node.js never terminate a sentence early.
  const sentences = text.split(/(?:[.!?])(?=\s|$)/);
  for (const sentence of sentences) {
    const mentionsFramersPkg = /@framers\/agentos|@framers\/sql-storage-adapter/i.test(sentence);
    const mentionsAgentOs = /\bagentos\b/i.test(sentence);
    if (!mentionsFramersPkg && !mentionsAgentOs) continue;
    const claimsOwnedList =
      /(?:built\s+and\s+(?:maintained|operated)|owned\s+and\s+operated|products\s+and\s+open-source\s+tools\s+built)\s+by\s+(?:our\s+team|manic\s+agency)/i.test(
        sentence,
      );
    const creditsContribution = /\bcontribute(?:\s+upstream)?\s+to\b|\bframers\s+lab\b/i.test(sentence);
    if (claimsOwnedList && !creditsContribution) {
      issues.push(`lists AgentOS/@framers package inside Manic Agency owned-product sentence: "${sentence.trim().slice(0, 140)}"`);
    }
  }
  return issues;
}

test('attribution helper rejects dotted-name and possessive AgentOS ownership claims while accepting contributor wording', () => {
  assert.ok(
    findAgentOsOwnershipViolations(
      'Commercial products built and maintained by Manic Agency LLC include AIWars.TV, AIWars.News, and @framers/agentos.',
    ).length > 0,
  );
  assert.ok(
    findAgentOsOwnershipViolations('Built on AgentOS, our open-source TypeScript GMI runtime.').length > 0,
  );
  assert.deepEqual(
    findAgentOsOwnershipViolations(
      'Commercial products and open-source tools built and maintained by Manic Agency LLC include DomainHQ, Term Social, AIWars.TV and AIWars.News, MagicLogger, and PortaPack. Our engineers also contribute upstream to Framers Lab open-source packages including @framers/agentos (an open-source AgentOS runtime we contribute to) and @framers/sql-storage-adapter.',
    ),
    [],
  );
});

test('llms.txt is exported and AgentOS references state contributor attribution across all visible pages', { skip }, () => {
  const llmsPath = join(out, 'llms.txt');
  assert.ok(existsSync(llmsPath), 'llms.txt is missing from out/');
  const llms = readFileSync(llmsPath, 'utf8');
  assert.match(llms, /an open-source AgentOS runtime we contribute to/i);
  assert.deepEqual(findAgentOsOwnershipViolations(llms), []);

  const all = pages();
  const byRoute = new Map(all.map((p) => [p.route, extractVisibleText(p.html)]));
  const bad = [];
  for (const [route, visible] of byRoute.entries()) {
    for (const issue of findAgentOsOwnershipViolations(visible)) {
      bad.push(`${route}: ${issue}`);
    }
  }
  for (const mustHave of ['/about', '/projects/ai/aiwars', '/blog/thinkpieces/aiwars-living-worlds-existential-ai-tv']) {
    const visible = byRoute.get(mustHave) || '';
    if (!/an open-source AgentOS runtime we contribute to/i.test(visible)) {
      bad.push(`${mustHave}: missing "an open-source AgentOS runtime we contribute to"`);
    }
  }
  const openSourceHtml = all.find((p) => p.route === '/open-source')?.html || '';
  if (/github\.com\/framerslab|Framers Lab/i.test(openSourceHtml)) {
    bad.push('/open-source: must keep Manic Agency LLC separate from Framers Lab repositories');
  }
  assert.deepEqual(bad, []);
});

test('every exported page declares the Google AdSense publisher account and ads.txt matches', { skip }, () => {
  const bad = [];
  for (const { route, html } of pages()) {
    if (meta(html, 'google-adsense-account') !== 'ca-pub-2980736763694584') {
      bad.push(`${route}: missing google-adsense-account meta tag`);
    }
  }
  assert.deepEqual(bad, []);
  const adsTxt = readFileSync(join(out, 'ads.txt'), 'utf8').trim();
  assert.equal(adsTxt, 'google.com, pub-2980736763694584, DIRECT, f08c47fec0942fa0');
});

test('editorial governance, named human Person authors, clean /team title, /velvet noindex, and zero coming-soon or profanity leaks', { skip }, () => {
  const all = pages();
  const byRoute = new Map(all.map((p) => [p.route, p.html]));
  assert.ok(byRoute.has('/about'), '/about is not exported');
  assert.ok(byRoute.has('/editorial-policy'), '/editorial-policy is not exported');

  const velvetHtml = byRoute.get('/velvet') || '';
  assert.match(head(velvetHtml), /<meta name="robots" content="noindex/i, '/velvet lacks noindex robots meta');

  const teamHtml = byRoute.get('/team') || '';
  const allTitlesOnTeam = [...teamHtml.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map((m) => m[1].trim());
  assert.deepEqual(allTitlesOnTeam, ['Team | Manic Agency']);

  const homeOrg = jsonLd(byRoute.get('/') || '')
    .map((raw) => JSON.parse(raw))
    .find((d) => d['@type'] === 'Organization');
  assert.equal(homeOrg?.publishingPrinciples, 'https://manic.agency/editorial-policy');

  const articlePages = all.filter((p) => /^\/blog\/[^/]+\/[^/]+$/.test(p.route));
  assert.ok(articlePages.length >= 5, `expected >= 5 blog articles, found ${articlePages.length}`);

  const bad = [];
  for (const { route, html } of articlePages) {
    if (route.startsWith('/blog/synthetic/')) continue;
    const articleLd = jsonLd(html)
      .map((raw) => JSON.parse(raw))
      .find((d) => d['@type'] === 'Article');
    if (!articleLd) {
      bad.push(`${route}: missing Article JSON-LD`);
    } else if (articleLd.author?.['@type'] !== 'Person' || !articleLd.author?.name || /^Manic Agen/i.test(articleLd.author.name)) {
      bad.push(`${route}: expected @type Person human author, got ${JSON.stringify(articleLd.author)}`);
    }
  }
  const stripElementBlocks = (input, tagName) => {
    const openNeedle = `<${tagName}`;
    const closeNeedle = `</${tagName}`;
    let cursor = 0;
    let outStr = '';
    const lower = input.toLowerCase();
    while (cursor < input.length) {
      const start = lower.indexOf(openNeedle, cursor);
      if (start === -1) {
        outStr += input.slice(cursor);
        break;
      }
      outStr += input.slice(cursor, start) + ' ';
      const closeStart = lower.indexOf(closeNeedle, start + openNeedle.length);
      if (closeStart === -1) break;
      const closeEnd = lower.indexOf('>', closeStart + closeNeedle.length);
      if (closeEnd === -1) break;
      cursor = closeEnd + 1;
    }
    return outStr;
  };
  for (const { route, html } of all) {
    const visibleHtml = stripElementBlocks(stripElementBlocks(html, 'script'), 'style');
    if (/\bbullshit\b/i.test(visibleHtml)) bad.push(`${route}: contains profanity leak`);
    if (/status-coming-soon|>\s*\[?\s*coming soon!?\s*\]?\s*</i.test(visibleHtml)) bad.push(`${route}: contains coming-soon badge`);
  }
  assert.deepEqual(bad, []);
});

test('the IndexNow key file is at the root and holds its own name', { skip }, () => {
  const keys = readdirSync(out).filter((f) => /^[a-f0-9]{32}\.txt$/.test(f));
  assert.equal(keys.length, 1);
  assert.equal(readFileSync(join(out, keys[0]), 'utf8').trim(), keys[0].replace(/\.txt$/, ''));
});

test('removed project and blog pages send visitors to a live page', { skip }, () => {
  for (const from of [
    'projects/ai/synthstack',
    'projects/ai/voice-chat-assistant',
    'projects/tools/seostory',
    'blog/research/domain-evaluation-landscape-2025',
    'blog/tutorials/contribute',
    'blog/tutorials/zero-cls-websocket-telemetry-interfaces',
    'blog/synthetic/ai-sociopaths',
  ]) {
    const file = join(out, `${from}.html`);
    assert.ok(existsSync(file), `${from} has no page`);
    const html = readFileSync(file, 'utf8');
    const dest = html.match(/http-equiv="refresh" content="0; url=([^"]+)"/)?.[1];
    assert.ok(dest, `${from} has no refresh`);
    assert.ok(existsSync(join(out, `${dest}.html`)), `${from} sends visitors to ${dest}, which is not exported`);
    assert.match(html, /name="robots" content="noindex"/);
  }
});

test('legacy project URLs point straight to each product in the static HTML', { skip }, () => {
  for (const [slug, target] of Object.entries({
    frame: 'https://frame.dev/',
    agentos: 'https://agentos.sh/',
    wunderland: 'https://wunderland.sh/',
    wilds: 'https://wilds.ai/',
    paracosm: 'https://paracosm.agentos.sh/',
    quarry: 'https://quarry.space/',
    'wunderland-sol': 'https://github.com/framerslab/wunderland-sol',
  })) {
    const file = join(out, 'projects', 'ai', slug + '.html');
    assert.ok(existsSync(file), 'missing static redirect for ' + slug);
    const html = readFileSync(file, 'utf8');
    assert.deepEqual(canonicalOf(html), [target]);
    assert.equal(html.match(/http-equiv="refresh" content="0; url=([^"]+)"/)?.[1], target);
    assert.ok(html.includes('<a href="' + target + '">'));
    assert.match(html, /name="robots" content="noindex"/);
  }
});
