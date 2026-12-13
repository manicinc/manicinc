// After a deploy, tell IndexNow search engines (Bing, Yandex and others, via
// api.indexnow.org) which pages are new or changed. Protocol:
// https://www.indexnow.org/documentation (POST a urlList with the key; the key
// file at https://<host>/<key>.txt proves the site is ours).
//
// usage: node scripts/indexnow-ping.mjs <sitemap before deploy> <sitemap just built>
// A page counts as changed when it is new or its lastmod differs. Waits up to
// ten minutes for GitHub Pages to serve the new sitemap, then submits. Never
// fails the deploy: problems are printed and the script exits 0.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const HOST = 'manic.agency';
const [beforePath, afterPath] = process.argv.slice(2);

function entries(xml) {
  const map = new Map();
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = m[1].match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    const lastmod = m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() || '';
    if (loc) map.set(loc, lastmod);
  }
  return map;
}

async function main() {
  const outDir = join(afterPath, '..');
  const keyFile = readdirSync(outDir).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
  if (!keyFile) return console.log('IndexNow: no key file in the export; nothing sent.');
  const key = readFileSync(join(outDir, keyFile), 'utf8').trim();

  const builtXml = readFileSync(afterPath, 'utf8');
  const after = entries(builtXml);
  const before = beforePath && existsSync(beforePath) ? entries(readFileSync(beforePath, 'utf8')) : new Map();
  const changed = [...after].filter(([loc, lastmod]) => !before.has(loc) || before.get(loc) !== lastmod).map(([loc]) => loc);
  if (!changed.length) return console.log('IndexNow: no new or changed pages.');

  // Wait for the new sitemap to be live, so engines fetch the new pages.
  for (let i = 0; i < 30; i++) {
    const live = await fetch(`https://${HOST}/sitemap.xml`, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
    if (live.trim() === builtXml.trim()) break;
    if (i === 29) console.log('IndexNow: the new sitemap is not live after ten minutes; sending anyway.');
    else await new Promise((r) => setTimeout(r, 20000));
  }

  const body = { host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList: changed.slice(0, 10000) };
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });
  console.log(`IndexNow: sent ${body.urlList.length} URLs, answer ${res.status} ${res.statusText}`);
  for (const u of body.urlList) console.log(`  ${u}`);
}

main().catch((e) => console.log(`IndexNow: not sent (${e.message})`));
