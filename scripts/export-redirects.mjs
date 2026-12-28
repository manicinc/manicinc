// Runs after `next build` on the static export in out/. GitHub Pages has no
// redirects, so project pages that were taken down get a small HTML page at
// their old address that sends the visitor to the closest live page and tells
// crawlers where to look (noindex, canonical, meta refresh).
//
// Only <address>.html files are written, never <address>/index.html: a folder
// index next to a page of the same name could change how GitHub Pages answers
// the address without a slash.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SITE = 'https://manic.agency';
const out = join(process.cwd(), 'out');

// Removed from the site; old address -> closest live page.
export const REMOVED = {
  ...JSON.parse(readFileSync(new URL('../src/lib/retired-projects.json', import.meta.url), 'utf8')),
  '/projects/ai/synthstack': '/projects/ai',
  '/projects/ai/voice-chat-assistant': '/projects/ai',
  '/projects/tools/seostory': '/projects/tools',
  '/projects/tools/logomaker': '/blog/thinkpieces/logomaker-an-experiment-in-human-computer-interaction-vibe-coding',
  '/projects/social': '/projects',
  '/blog/research/domain-evaluation-landscape-2025': '/projects/ai/domainhq',
  '/blog/research/multi-provider-search-and-neural-reranking': '/blog',
  '/blog/research/consent-scope-hashing-and-gpc-gating': '/blog',
  '/blog/tutorials/zero-cls-websocket-telemetry-interfaces': '/blog',
  '/blog/tutorials/schema-validated-llm-json-with-zod': '/blog',
  '/blog/tutorials/deterministic-ci-only-production-deploys': '/blog',
  '/blog/tutorials/cross-engine-sql-migrations-sqlite-postgres': '/blog',
  '/blog/tutorials/contribute': '/blog',
  '/blog/synthetic': '/blog',
  '/blog/synthetic/ai-sociopaths': '/blog',
  '/blog/synthetic/the-meat-interface': '/blog',
};

// Redirects are literal project or blog paths, or HTTPS product pages. Reject any
// mapping that could escape the export tree or change the stub's markup.
for (const [from, target] of Object.entries(REMOVED)) {
  if (!/^\/(?:projects|blog)\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(from) ||
      !/^(?:https:\/\/[a-z0-9.-]+)?\/[a-z0-9/-]*$/.test(target) || target.startsWith('//')) {
    throw new Error('Invalid redirect for ' + from);
  }
}

function stub(target) {
  const url = new URL(target, SITE).href;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title>` +
    `<meta name="robots" content="noindex"><link rel="canonical" href="${url}">` +
    `<meta http-equiv="refresh" content="0; url=${target}"></head>` +
    `<body><p>This page is at <a href="${target}">${url}</a>.</p></body></html>\n`;
}

if (!existsSync(out)) {
  console.error('out/ is missing: run next build first');
  process.exit(1);
}

let made = 0;
for (const [from, to] of Object.entries(REMOVED)) {
  const file = join(out, `${from}.html`);
  if (existsSync(file) || existsSync(join(out, from))) continue; // a live page or folder holds the address
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, stub(to));
  made++;
}
console.log(`export-redirects: wrote ${made} redirect pages`);
