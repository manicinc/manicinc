// src/lib/githubStats.ts
// Repository stats for project pages, read once at build time. Visitors'
// browsers no longer call api.github.com (60 unauthenticated calls an hour per
// address, so busy offices and repeat visits saw the panel fail). GITHUB_TOKEN,
// when the build has one, raises the build's own limit; it is read on the
// server only and never reaches the page.
import 'server-only';

export type RepoStats = {
  meta: {
    html_url?: string;
    stargazers_count?: number;
    forks_count?: number;
    subscribers_count?: number;
    open_issues_count?: number;
    size?: number;
    license?: { name?: string; spdx_id?: string } | null;
    created_at?: string;
    pushed_at?: string;
    homepage?: string | null;
    owner?: { login?: string; avatar_url?: string; html_url?: string };
  };
  languages: Record<string, number>;
  contributors: { login: string; avatar_url: string; html_url: string; contributions: number }[];
};

function parse(url: string): { owner: string; repo: string } | null {
  const m = url.match(/github\.com[:/]([\w-]+)\/([\w.-]+)/);
  return m ? { owner: m[1], repo: m[2].replace(/\.git$/, '') } : null;
}

async function get<T>(path: string): Promise<T | null> {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'manic.agency-build' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const res = await fetch(`https://api.github.com${path}`, { headers, cache: 'force-cache' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getRepoStats(githubUrl?: string | null): Promise<RepoStats | null> {
  const r = githubUrl ? parse(githubUrl) : null;
  if (!r) return null;
  const base = `/repos/${r.owner}/${r.repo}`;
  const [meta, languages, contributors] = await Promise.all([
    get<RepoStats['meta'] & Record<string, unknown>>(base),
    get<Record<string, number>>(`${base}/languages`),
    get<RepoStats['contributors']>(`${base}/contributors?per_page=12`),
  ]);
  if (!meta) return null;
  return {
    meta: {
      html_url: meta.html_url,
      stargazers_count: meta.stargazers_count,
      forks_count: meta.forks_count,
      subscribers_count: meta.subscribers_count,
      open_issues_count: meta.open_issues_count,
      size: meta.size,
      license: meta.license ? { name: meta.license.name, spdx_id: meta.license.spdx_id } : null,
      created_at: meta.created_at,
      pushed_at: meta.pushed_at,
      homepage: meta.homepage,
      owner: meta.owner ? { login: meta.owner.login, avatar_url: meta.owner.avatar_url, html_url: meta.owner.html_url } : undefined,
    },
    languages: languages || {},
    contributors: Array.isArray(contributors)
      ? contributors.map((c) => ({ login: c.login, avatar_url: c.avatar_url, html_url: c.html_url, contributions: c.contributions }))
      : [],
  };
}
