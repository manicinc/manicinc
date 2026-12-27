// src/app/open-source/OpenSourcePageClient.tsx
'use client';

import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';
import styles from './OpenSource.module.css';

export interface SnapshotRepository {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  stargazers_count: number;
  watchers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  topics: string[];
  updated_at: string;
  created_at: string;
  pushed_at: string;
  license: {
    key: string;
    name: string;
    url: string | null;
  } | null;
  archived: boolean;
  size: number;
  is_meta?: boolean;
  owner: {
    login: string;
    avatar_url: string;
    html_url: string;
  };
}

export interface EcosystemContribution {
  name: string;
  ownerLabel: string;
  description: string;
  language: string;
  license: string;
  repoUrl: string;
  homepage: string | null;
  topics: string[];
}

export interface SnapshotOrg {
  login: string;
  avatar_url: string;
  html_url: string;
  name: string | null;
  bio: string | null;
  blog: string | null;
  followers: number;
  following: number;
  public_repos: number;
  total_public_repos?: number;
  location: string | null;
  twitter_username?: string | null;
}

export interface OpenSourceSnapshot {
  snapshotDate: string;
  org: SnapshotOrg;
  repositories: SnapshotRepository[];
  ecosystemContributions: EcosystemContribution[];
}

interface OpenSourcePageClientProps {
  initialSnapshot: OpenSourceSnapshot;
}

const Icons = {
  GitHub: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.373 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.6.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.5 11.5 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.565 21.796 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    </svg>
  ),
  Star: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  Fork: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <circle cx="18" cy="6" r="3" />
      <path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9" />
      <path d="M12 12v3" />
    </svg>
  ),
  Code: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  ),
  ExternalLink: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  Search: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.35-4.35" />
    </svg>
  ),
  Grid: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </svg>
  ),
  List: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  ),
  BarChart: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  ),
  Heart: ({ className = '' }: { className?: string }) => (
    <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),
};

const languageColors: Record<string, string> = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Shell: '#89e051',
  Go: '#00ADD8',
  Rust: '#dea584',
  Default: '#8b949e',
};

type PillFilter =
  | { kind: 'all'; key: 'all'; label: string }
  | { kind: 'language'; key: string; value: string; label: string }
  | { kind: 'topic'; key: string; value: string; label: string };

function formatShortDate(dateString: string | undefined): string {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatRepoSize(kb: number): string {
  if (!kb || kb <= 0) return '< 1 KB';
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function cleanLicenseLabel(license: SnapshotRepository['license']): string {
  if (!license) return 'Source Available';
  if (license.key === 'mit') return 'MIT';
  return license.name.replace(/\s+License$/i, '');
}

function liveActionLabel(repo: SnapshotRepository): string {
  if (!repo.homepage) return 'Docs';
  if (/github\.io|manic\.agency|magiclog\.io|synthstack\.app|portapack\.app|logomaker/i.test(repo.homepage)) {
    return repo.name === 'portapack' || repo.name === 'magiclogger' ? 'Docs' : 'Live App';
  }
  return 'Docs';
}

export default function OpenSourcePageClient({ initialSnapshot }: OpenSourcePageClientProps) {
  const { org, snapshotDate, repositories: allRepos, ecosystemContributions } = initialSnapshot;

  const [activeFilterKey, setActiveFilterKey] = useState<string>('all');
  const [includeMeta, setIncludeMeta] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'stars' | 'pushed' | 'name'>('stars');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'stats'>('grid');
  const [expandedRepoIds, setExpandedRepoIds] = useState<Record<number, boolean>>({});

  // Horizontal scroll state for filter pill carousel
  const pillTrackRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [hasPillOverflow, setHasPillOverflow] = useState(true);

  const updatePillScrollState = useCallback(() => {
    const el = pillTrackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setHasPillOverflow(maxScroll > 2);
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    updatePillScrollState();
    const el = pillTrackRef.current;
    if (!el) return;
    el.addEventListener('scroll', updatePillScrollState, { passive: true });
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => updatePillScrollState());
      ro.observe(el);
    }
    window.addEventListener('resize', updatePillScrollState);
    return () => {
      el.removeEventListener('scroll', updatePillScrollState);
      ro?.disconnect();
      window.removeEventListener('resize', updatePillScrollState);
    };
  }, [updatePillScrollState]);

  const scrollPillTrack = useCallback((direction: -1 | 1) => {
    const el = pillTrackRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }, []);

  const handlePillTrackKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollPillTrack(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollPillTrack(1);
      }
    },
    [scrollPillTrack]
  );

  const codeRepos = useMemo(() => allRepos.filter((r) => !r.is_meta), [allRepos]);
  const metaRepos = useMemo(() => allRepos.filter((r) => r.is_meta), [allRepos]);
  const visiblePool = useMemo(() => (includeMeta ? allRepos : codeRepos), [includeMeta, allRepos, codeRepos]);

  const getLanguageColor = useCallback((language: string | null): string => {
    if (!language) return languageColors.Default;
    return languageColors[language] || languageColors.Default;
  }, []);

  const pillFilters = useMemo<PillFilter[]>(() => {
    const langCounts = new Map<string, number>();
    for (const r of visiblePool) {
      if (r.language) langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
    }
    const langs = Array.from(langCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([lang, count]) => ({
        kind: 'language' as const,
        key: `lang:${lang}`,
        value: lang,
        label: `${lang} (${count})`,
      }));

    const featuredTopics: Array<{ topic: string; label: string }> = [
      { topic: 'bundler', label: 'Bundler & CLI' },
      { topic: 'typography', label: 'Typography & Vector' },
      { topic: 'logging', label: 'Observability' },
      { topic: 'starter', label: 'Starter Kits' },
      { topic: 'seo-friendly', label: 'Static & SEO' },
      { topic: 'sim-games', label: 'Browser Games' },
    ];

    const topicPills = featuredTopics
      .filter(({ topic }) => visiblePool.some((r) => r.topics?.includes(topic)))
      .map(({ topic, label }) => ({
        kind: 'topic' as const,
        key: `topic:${topic}`,
        value: topic,
        label,
      }));

    return [
      { kind: 'all', key: 'all', label: `All (${visiblePool.length})` },
      ...langs,
      ...topicPills,
    ];
  }, [visiblePool]);

  const activeFilter = useMemo(
    () => pillFilters.find((f) => f.key === activeFilterKey) ?? pillFilters[0],
    [pillFilters, activeFilterKey]
  );

  const filteredRepositories = useMemo(() => {
    let list = [...visiblePool];
    if (activeFilter.kind === 'language') {
      list = list.filter((r) => r.language === activeFilter.value);
    } else if (activeFilter.kind === 'topic') {
      list = list.filter((r) => r.topics?.includes(activeFilter.value));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          (r.description && r.description.toLowerCase().includes(q)) ||
          (r.language && r.language.toLowerCase().includes(q)) ||
          (r.topics && r.topics.some((t) => t.toLowerCase().includes(q)))
      );
    }

    list.sort((a, b) => {
      if (sortBy === 'stars') {
        const diff = (b.stargazers_count || 0) - (a.stargazers_count || 0);
        if (diff !== 0) return diff;
        return new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime();
      }
      if (sortBy === 'pushed') {
        return new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime();
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [visiblePool, activeFilter, searchQuery, sortBy]);

  const languagesSummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of visiblePool) {
      if (r.language) counts.set(r.language, (counts.get(r.language) || 0) + 1);
    }
    const denom = Math.max(1, visiblePool.filter((r) => r.language).length);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([lang, count]) => ({
        lang,
        count,
        percentage: Math.round((count / denom) * 100),
      }));
  }, [visiblePool]);

  const allTopicsSummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of visiblePool) {
      for (const t of r.topics || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [visiblePool]);

  const toggleDetails = useCallback((id: number) => {
    setExpandedRepoIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const totalStars = useMemo(
    () => visiblePool.reduce((sum, r) => sum + (r.stargazers_count || 0), 0),
    [visiblePool]
  );
  const totalForks = useMemo(
    () => visiblePool.reduce((sum, r) => sum + (r.forks_count || 0), 0),
    [visiblePool]
  );

  const hasActiveFilter = activeFilterKey !== 'all' || searchQuery.trim().length > 0 || includeMeta;

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.bgDecor} aria-hidden="true" />

      {/* Compact Studio Header */}
      <header className={styles.headerSection}>
        <div className={styles.container}>
          <div className={styles.headerTopMeta}>
            <a
              href={org.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.orgBadgeLink}
            >
              <Icons.GitHub />
              <span>github.com/{org.login}</span>
            </a>
            <span className={styles.metaDot} aria-hidden="true">·</span>
            <span>{codeRepos.length} software packages</span>
            <span className={styles.metaDot} aria-hidden="true">·</span>
            <span>MIT licensed</span>
            <span className={styles.metaDot} aria-hidden="true">·</span>
            <span>Snapshot {snapshotDate}</span>
          </div>

          <div className={styles.headerMainRow}>
            <div className={styles.headerCopy}>
              <h1 className={styles.pageTitle}>Open Source Software &amp; Developer Tools</h1>
              <p className={styles.pageLead}>
                We publish standalone CLI bundlers, vector design tools, structured loggers, and starter kits under Manic Agency LLC, and contribute upstream to open-source TypeScript infrastructure.
              </p>
            </div>

            <div className={styles.headerActions}>
              <Link prefetch={false} href="/contact" className={styles.primaryCta}>
                <span>Start a Custom Build</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href={org.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryAction}
              >
                <Icons.GitHub />
                <span>GitHub Org</span>
                <Icons.ExternalLink />
              </a>
              <a
                href="https://github.com/sponsors/manicinc"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryAction}
              >
                <Icons.Heart />
                <span>Sponsor</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Single-Row Sticky Filter, Pill Carousel & View Bar */}
      <section className={styles.controlsSection} aria-label="Filter and sort repositories">
        <div className={styles.container}>
          <div className={styles.controlBar}>
            {/* Search Input */}
            <div className={styles.searchBox}>
              <span className={styles.searchIconWrap} aria-hidden="true">
                <Icons.Search />
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search packages, languages, topics…"
                aria-label="Search open-source repositories"
                className={styles.searchInput}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={styles.clearInputBtn}
                  aria-label="Clear search query"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Horizontal Pill Carousel with Left/Right Arrow Buttons */}
            <div className={styles.pillCarouselWrap}>
              {hasPillOverflow && (
                <button
                  type="button"
                  onClick={() => scrollPillTrack(-1)}
                  disabled={!canScrollLeft}
                  className={styles.carouselArrowBtn}
                  aria-label="Scroll filter pills left"
                >
                  ‹
                </button>
              )}
              <div
                ref={pillTrackRef}
                className={styles.pillTrack}
                role="toolbar"
                aria-label="Filter by language or topic"
                tabIndex={0}
                onKeyDown={handlePillTrackKeyDown}
              >
                {pillFilters.map((pill) => {
                  const active = activeFilter.key === pill.key;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setActiveFilterKey(pill.key);
                        if (viewMode === 'stats') setViewMode('grid');
                      }}
                      className={`${styles.filterChip} ${active ? styles.filterChipActive : ''}`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
                {metaRepos.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={includeMeta}
                    onClick={() => setIncludeMeta((v) => !v)}
                    className={`${styles.filterChip} ${includeMeta ? styles.filterChipActive : ''}`}
                  >
                    Include org meta ({metaRepos.length})
                  </button>
                )}
              </div>
              {hasPillOverflow && (
                <button
                  type="button"
                  onClick={() => scrollPillTrack(1)}
                  disabled={!canScrollRight}
                  className={styles.carouselArrowBtn}
                  aria-label="Scroll filter pills right"
                >
                  ›
                </button>
              )}
            </div>

            {/* Sort + Labeled View Switch */}
            <div className={styles.rightControls}>
              <div className={styles.sortWrap}>
                <label htmlFor="os-sort-select" className="sr-only">
                  Sort repositories
                </label>
                <select
                  id="os-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'stars' | 'pushed' | 'name')}
                  className={styles.sortSelect}
                  aria-label="Sort repositories"
                >
                  <option value="stars">Sort: Most Stars</option>
                  <option value="pushed">Sort: Latest Push</option>
                  <option value="name">Sort: Name A–Z</option>
                </select>
              </div>

              <div className={styles.viewSwitch} role="group" aria-label="Repository view mode">
                <button
                  type="button"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                  className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
                >
                  <Icons.Grid />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
                >
                  <Icons.List />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'stats'}
                  onClick={() => setViewMode('stats')}
                  className={`${styles.viewBtn} ${viewMode === 'stats' ? styles.viewBtnActive : ''}`}
                >
                  <Icons.BarChart />
                  <span>Stats</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className={styles.contentSection} aria-label="Open-source packages">
        <div className={styles.container}>
          <div className={styles.resultsBar}>
            <p className={styles.resultsCount}>
              Showing <strong>{filteredRepositories.length}</strong> of{' '}
              <strong>{visiblePool.length}</strong> Manic Agency{' '}
              {includeMeta ? 'repositories' : 'packages'}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setActiveFilterKey('all');
                  setSearchQuery('');
                  setIncludeMeta(false);
                }}
                className={styles.resetBtn}
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredRepositories.length === 0 && viewMode !== 'stats' && (
            <div className={styles.emptyBox}>
              <h2 className={styles.emptyTitle}>No matching repositories</h2>
              <p className={styles.emptyCopy}>
                No packages matched your current search or filter selection.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilterKey('all');
                  setSearchQuery('');
                }}
                className={styles.resetBtn}
              >
                Show all packages
              </button>
            </div>
          )}

          {/* Grid View */}
          {viewMode === 'grid' && filteredRepositories.length > 0 && (
            <div className={styles.repoGrid}>
              {filteredRepositories.map((repo) => {
                const isExpanded = !!expandedRepoIds[repo.id];
                const hasLiveLink =
                  !!repo.homepage && repo.homepage !== repo.html_url && !repo.homepage.endsWith('#readme');
                return (
                  <article key={repo.id} className={styles.repoCard}>
                    <div className={styles.cardTopRow}>
                      <span className={styles.ownerBadge}>
                        {repo.is_meta ? 'Manic Agency · Org Meta' : `Manic Agency LLC · ${cleanLicenseLabel(repo.license)}`}
                      </span>
                      <div className={styles.metricRow} aria-label="Repository metrics">
                        <span className={styles.metricPill} title={`${repo.stargazers_count} stars`}>
                          <Icons.Star className={styles.starIcon} />
                          <span>{repo.stargazers_count}</span>
                        </span>
                        <span className={styles.metricPill} title={`${repo.forks_count} forks`}>
                          <Icons.Fork className={styles.forkIcon} />
                          <span>{repo.forks_count}</span>
                        </span>
                      </div>
                    </div>

                    <h2 className={styles.cardTitle}>
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.cardTitleLink}
                      >
                        <Icons.Code className={styles.titleIcon} />
                        <span>{repo.name}</span>
                      </a>
                    </h2>

                    <p className={styles.cardDescription}>
                      {repo.description || 'Open-source repository maintained by Manic Agency LLC.'}
                    </p>

                    <div className={styles.metaChipRow}>
                      {repo.language && (
                        <span className={styles.langTag}>
                          <span
                            className={styles.langDot}
                            style={{ backgroundColor: getLanguageColor(repo.language) }}
                            aria-hidden="true"
                          />
                          <span>{repo.language}</span>
                        </span>
                      )}
                      {repo.topics?.slice(0, 3).map((topic) => (
                        <span key={topic} className={styles.topicTag}>
                          {topic}
                        </span>
                      ))}
                    </div>

                    {isExpanded && (
                      <dl className={styles.inlineDetails}>
                        <div>
                          <dt>Repository</dt>
                          <dd>{repo.full_name}</dd>
                        </div>
                        <div>
                          <dt>Latest Push</dt>
                          <dd>{formatShortDate(repo.pushed_at)}</dd>
                        </div>
                        <div>
                          <dt>Created</dt>
                          <dd>{formatShortDate(repo.created_at)}</dd>
                        </div>
                        <div>
                          <dt>Bundle / Source</dt>
                          <dd>{formatRepoSize(repo.size)}</dd>
                        </div>
                      </dl>
                    )}

                    <div className={styles.cardActions}>
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.cardLinkPrimary}
                      >
                        <Icons.GitHub />
                        <span>GitHub</span>
                        <Icons.ExternalLink />
                      </a>
                      {hasLiveLink && repo.homepage && (
                        <a
                          href={repo.homepage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.cardLinkSecondary}
                        >
                          <span>{liveActionLabel(repo)}</span>
                          <Icons.ExternalLink />
                        </a>
                      )}
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleDetails(repo.id)}
                        className={styles.detailsToggleBtn}
                      >
                        {isExpanded ? 'Hide details' : 'Details'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && filteredRepositories.length > 0 && (
            <div className={styles.listWrap}>
              {filteredRepositories.map((repo) => {
                const hasLiveLink =
                  !!repo.homepage && repo.homepage !== repo.html_url && !repo.homepage.endsWith('#readme');
                return (
                  <article key={repo.id} className={styles.listRow}>
                    <div className={styles.listMain}>
                      <div className={styles.listTitleLine}>
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.listRepoLink}
                        >
                          {repo.full_name}
                        </a>
                        <span className={styles.ownerBadge}>
                          {cleanLicenseLabel(repo.license)}
                        </span>
                        {repo.language && (
                          <span className={styles.langTag}>
                            <span
                              className={styles.langDot}
                              style={{ backgroundColor: getLanguageColor(repo.language) }}
                              aria-hidden="true"
                            />
                            <span>{repo.language}</span>
                          </span>
                        )}
                      </div>
                      <p className={styles.listDescription}>
                        {repo.description || 'Open-source repository maintained by Manic Agency LLC.'}
                      </p>
                    </div>

                    <div className={styles.listRight}>
                      <span className={styles.metricPill}>
                        <Icons.Star className={styles.starIcon} />
                        <span>{repo.stargazers_count}</span>
                      </span>
                      <span className={styles.listDate}>Pushed {formatShortDate(repo.pushed_at)}</span>
                      <div className={styles.listActionBtns}>
                        {hasLiveLink && repo.homepage && (
                          <a
                            href={repo.homepage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.cardLinkSecondary}
                          >
                            <span>{liveActionLabel(repo)}</span>
                            <Icons.ExternalLink />
                          </a>
                        )}
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.cardLinkPrimary}
                        >
                          <Icons.GitHub />
                          <span>GitHub</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Stats View */}
          {viewMode === 'stats' && (
            <div className={styles.statsWrap}>
              <div className={styles.statsKpiGrid}>
                <div className={styles.kpiCard}>
                  <span className={styles.kpiLabel}>Published Packages</span>
                  <strong className={styles.kpiValue}>{visiblePool.length}</strong>
                  <span className={styles.kpiSub}>Snapshot {snapshotDate}</span>
                </div>
                <div className={styles.kpiCard}>
                  <span className={styles.kpiLabel}>GitHub Stars</span>
                  <strong className={styles.kpiValue}>{totalStars}</strong>
                  <span className={styles.kpiSub}>Across Manic Agency repos</span>
                </div>
                <div className={styles.kpiCard}>
                  <span className={styles.kpiLabel}>Community Forks</span>
                  <strong className={styles.kpiValue}>{totalForks}</strong>
                  <span className={styles.kpiSub}>MIT open licensing</span>
                </div>
                <div className={styles.kpiCard}>
                  <span className={styles.kpiLabel}>Upstream Runtimes</span>
                  <strong className={styles.kpiValue}>{ecosystemContributions.length}</strong>
                  <span className={styles.kpiSub}>Framers Lab ecosystem</span>
                </div>
              </div>

              <div className={styles.statsPanelsGrid}>
                <div className={styles.statsPanel}>
                  <h2 className={styles.panelHeading}>Language Breakdown</h2>
                  <div className={styles.langBarList}>
                    {languagesSummary.map(({ lang, count, percentage }) => (
                      <div key={lang} className={styles.langBarRow}>
                        <div className={styles.langBarHeader}>
                          <span className={styles.langTag}>
                            <span
                              className={styles.langDot}
                              style={{ backgroundColor: getLanguageColor(lang) }}
                              aria-hidden="true"
                            />
                            <span>{lang}</span>
                          </span>
                          <span className={styles.langBarCount}>
                            {count} {count === 1 ? 'repo' : 'repos'} ({percentage}%)
                          </span>
                        </div>
                        <div className={styles.langBarTrack}>
                          <div
                            className={styles.langBarFill}
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: getLanguageColor(lang),
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={styles.statsPanel}>
                  <h2 className={styles.panelHeading}>Topics</h2>
                  <div className={styles.topicCloud}>
                    {allTopicsSummary.map(([topic, count]) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => {
                          setSearchQuery(topic);
                          setViewMode('grid');
                        }}
                        className={styles.filterChip}
                      >
                        {topic} ({count})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Upstream Ecosystem Contributions */}
          {ecosystemContributions.length > 0 && (
            <section className={styles.upstreamSection} aria-labelledby="upstream-heading">
              <div className={styles.upstreamHeader}>
                <div>
                  <h2 id="upstream-heading" className={styles.upstreamTitle}>
                    Upstream Ecosystem Contributions
                  </h2>
                  <p className={styles.upstreamLead}>
                    Core TypeScript runtimes and database adapters maintained by Framers Lab that we contribute to and run across our production systems.
                  </p>
                </div>
              </div>

              <div className={styles.upstreamGrid}>
                {ecosystemContributions.map((item) => (
                  <article key={item.name} className={styles.repoCard}>
                    <div className={styles.cardTopRow}>
                      <span className={styles.upstreamBadge}>
                        {item.ownerLabel} · {item.license}
                      </span>
                      <span className={styles.langTag}>
                        <span
                          className={styles.langDot}
                          style={{ backgroundColor: getLanguageColor(item.language) }}
                          aria-hidden="true"
                        />
                        <span>{item.language}</span>
                      </span>
                    </div>

                    <h3 className={styles.cardTitle}>
                      <a
                        href={item.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.cardTitleLink}
                      >
                        <Icons.Code className={styles.titleIcon} />
                        <span>{item.name}</span>
                      </a>
                    </h3>

                    <p className={styles.cardDescription}>{item.description}</p>

                    <div className={styles.metaChipRow}>
                      {item.topics.map((topic) => (
                        <span key={topic} className={styles.topicTag}>
                          {topic}
                        </span>
                      ))}
                    </div>

                    <div className={styles.cardActions}>
                      <a
                        href={item.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.cardLinkPrimary}
                      >
                        <Icons.GitHub />
                        <span>Upstream Repo</span>
                        <Icons.ExternalLink />
                      </a>
                      {item.homepage && item.homepage !== item.repoUrl && (
                        <a
                          href={item.homepage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.cardLinkSecondary}
                        >
                          <span>Documentation</span>
                          <Icons.ExternalLink />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
