// src/app/sitemap.xml/route.ts
// lastmod is the date the page's content last changed: a post or project's own
// date (or its file's last commit), and for the other pages the last commit to
// the files that make them. A page with no known date gets no lastmod rather
// than the build time, which changed on every deploy and told crawlers nothing.
import { execFileSync } from 'node:child_process';
import { getAllPosts } from '@/lib/getAllPosts';
import { getAllProjects } from '@/lib/getAllProjects';
import { SITE_URL } from '@/lib/pageMetadata';

export const dynamic = 'force-static';

function gitDate(paths: string[]): string | null {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...paths], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return out || null;
  } catch {
    return null;
  }
}

function iso(date?: string | null): string | null {
  if (!date) return null;
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function latest(...dates: (string | null | undefined)[]): string | null {
  const times = dates.map(iso).filter((d): d is string => !!d).sort();
  return times.length ? times[times.length - 1] : null;
}

type Entry = { path: string; lastmod: string | null };

// Paths come from file names and frontmatter; escape them so a stray & or < cannot break the XML.
const xmlEscape = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export async function GET() {
  const posts = getAllPosts().filter((p) => !p.draft && p.category && p.slug && !String(p.category).includes('/'));
  const projects = getAllProjects().filter((p) => !p.draft);

  const postDate = (p: (typeof posts)[number]) => latest(p.lastModified, p.date);
  const projectDate = (p: (typeof projects)[number]) => latest(p.modifiedDate, p.date);
  const newestPost = latest(...posts.map(postDate));
  const newestProject = latest(...projects.map(projectDate));

  const page = (path: string, dir: string, ...extra: (string | null)[]): Entry => ({
    path,
    lastmod: latest(gitDate([dir]), ...extra),
  });

  const entries: Entry[] = [
    page('/', 'src/app/page.tsx', gitDate(['src/components/HeroSection.tsx', 'src/components/Services', 'src/components/Intro']), newestPost, newestProject),
    page('/projects', 'src/app/projects/page.tsx', newestProject),
    page('/blog', 'src/app/blog/page.tsx', newestPost),
    page('/open-source', 'src/app/open-source'),
    page('/about', 'src/app/about'),
    page('/team', 'src/app/team'),
    page('/mission', 'src/app/mission'),
    page('/process', 'src/app/process'),
    page('/contact', 'src/app/contact'),
    page('/faq', 'src/app/faq'),
    page('/newsletter', 'src/app/newsletter'),
    page('/tags', 'src/app/tags/page.tsx', newestPost),
    page('/sitemap', 'src/app/sitemap', newestPost, newestProject),
    page('/privacy', 'src/app/privacy'),
    page('/terms', 'src/app/terms'),
    page('/editorial-policy', 'src/app/editorial-policy'),
  ];

  for (const cat of Array.from(new Set(posts.map((p) => String(p.category)))).sort()) {
    entries.push({ path: `/blog/${cat}`, lastmod: latest(...posts.filter((p) => p.category === cat).map(postDate)) });
  }
  for (const cat of Array.from(new Set(projects.map((p) => p.category))).sort()) {
    entries.push({ path: `/projects/${cat}`, lastmod: latest(...projects.filter((p) => p.category === cat).map(projectDate)) });
  }
  for (const p of posts) entries.push({ path: `/blog/${p.category}/${p.slug}`, lastmod: postDate(p) });
  for (const p of projects) entries.push({ path: `/projects/${p.category}/${p.slug}`, lastmod: projectDate(p) });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map((e) => `  <url>\n    <loc>${xmlEscape(SITE_URL + (e.path === '/' ? '/' : e.path))}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ''}\n  </url>`)
  .join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml' },
  });
}
