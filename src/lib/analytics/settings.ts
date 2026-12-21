/**
 * The site's analytics settings for the shared library `@framerslab/analytics-consent` (installed, never copied): the
 * paths, the configuration a build makes from its ids, and every word the consent bar, the footer's line and the
 * privacy page's choices show.
 *
 * Data alone (no React, no `window`, no `process.env`), so the root layout, the footer, the privacy page and the
 * consent tests read the same values.
 *
 * Three purposes run: `count` (Plausible, our own copy of its tracker posting to the shared instance at
 * analytics.manic.agency), `measure` (Google Analytics 4 across public pages, and Google AdSense on blog articles only)
 * and `record` (Microsoft Clarity).
 *
 * @module lib/analytics/settings
 */
import type { AnalyticsConfig, AnalyticsWords } from '@framerslab/analytics-consent';

/**
 * Where the count runs and where Google Analytics and Clarity may load after a yes (the library's `publicPaths`: `/`
 * exactly, every other path with what is under it). The site has no accounts and no address that carries a token, so
 * every section is public.
 */
export const PUBLIC_PATHS: readonly string[] = [
  '/',
  '/blog',
  '/projects',
  '/tags',
  '/contact',
  '/about',
  '/faq',
  '/mission',
  '/newsletter',
  '/open-source',
  '/process',
  '/team',
  '/privacy',
  '/terms',
  '/editorial-policy',
  '/sitemap',
  '/velvet',
  '/offline',
];

/** No address on the site carries a token (no sign-in, no emailed links that land here with one). */
export const TOKEN_PATHS: readonly string[] = [];

/** The shared Plausible Community Edition instance's event address; the tracker posts there straight from the page. */
export const PLAUSIBLE_ENDPOINT = 'https://analytics.manic.agency/api/event';

/** The site's own copy of Plausible's tracker (`public/js/stats.js`). */
export const PLAUSIBLE_SCRIPT = '/js/stats.js';

/** The Google AdSense publisher account declared in `public/ads.txt` and `<meta name="google-adsense-account">`. */
export const BLOG_ADSENSE_CLIENT = 'ca-pub-2980736763694584';

/** The responsive Google AdSense display unit slot rendered below `/blog/[category]/[slug]` articles after consent. */
export const BLOG_ADSENSE_SLOT = '4220874932';

/** Minimum article body word count required before a non-synthetic blog article may render the AdSense unit. */
export const BLOG_ADSENSE_MIN_WORDS = 650;

/** The ids a build is made with, from its environment (CI's repository variables). An empty or missing id is off. */
export interface AnalyticsIds {
  /** The site the count goes under (`manic.agency`), or nothing for a build with no count. */
  plausibleDomain?: string | null;
  /** The GA4 measurement id (`G-...`). */
  ga4?: string | null;
  /** The Microsoft Clarity project id. */
  clarity?: string | null;
}

function idOf(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * The library's configuration for a build, or null when the build has no ids at all (a local build), in which case
 * nothing is written into the page and no bar shows. The count posts straight to the shared instance, so it loads only
 * where the third parties may (`where: 'open'`), as the library's README asks of a site with no event route of its own.
 * PostHog is not used on this site.
 */
export function analyticsConfig(ids: AnalyticsIds): AnalyticsConfig | null {
  const domain = idOf(ids.plausibleDomain);
  const config: AnalyticsConfig = {
    product: 'Manic Agency',
    plausible: domain === null ? null : { domain, script: PLAUSIBLE_SCRIPT, endpoint: PLAUSIBLE_ENDPOINT, where: 'open' },
    ga4: idOf(ids.ga4),
    clarity: idOf(ids.clarity),
    posthog: null,
    tokenPaths: TOKEN_PATHS,
    publicPaths: PUBLIC_PATHS,
    // No answer was ever stored here under the library's keys: the site's earlier banners kept theirs elsewhere.
    scopeBefore: null,
  };
  const set = [config.plausible, config.ga4, config.clarity].filter((layer) => layer !== null).length;
  if (set === 0) return null;
  // The words and their hashes are for the three purposes together: a build with some ids and not others would show
  // fewer rows under hashes that name three.
  if (set !== 3) throw new Error('Set all three analytics ids (MANIC_PLAUSIBLE_DOMAIN, MANIC_GA4_ID, MANIC_CLARITY_ID) or none.');
  return config;
}

/**
 * The SHA-256 of `choicesText(ANALYTICS_WORDS, ['count', 'measure', 'record'])`. Every hash here comes from CI's words
 * test (`tests/consent/words.spec.ts`), never from a developer's machine; the test fails with the right values when a
 * word changes.
 */
const CHOICES_HASH = '23958195498edf81b125b17ec9ea2afb9abcb45c2d3788907653671e04a5d67c';

/** Every word the bar, the footer's line and the privacy page's choices show. */
export const ANALYTICS_WORDS: AnalyticsWords = {
  legend: 'Analytics choices',
  purposes: {
    necessary: {
      label: 'Strictly necessary',
      line: 'Your theme, your reading settings on the blog, whether you closed the newsletter pop-up, and this choice.',
      state: 'Always on',
    },
    count: {
      label: 'Count visits without cookies',
      line: 'Our own copy of Plausible counts visits, the pages opened, messages sent and newsletter sign-ups without cookies, and keeps nothing that names you.',
      short: 'cookieless count',
      revision: 1,
    },
    measure: {
      label: 'Measure use and show blog ads, with cookies',
      line: 'Google Analytics sees which pages you open, the site that sent you, and when you send a message or sign up for the newsletter, and sets cookies that recognise this browser on your next visit. On blog articles only, Google AdSense loads one ad unit and sets advertising cookies so Google and its partners can choose and measure ads; the agency home, project and contact pages stay ad-free.',
      short: 'measurement and blog ads',
      revision: 2,
    },
    record: {
      label: 'Record how pages are used',
      line: 'Microsoft Clarity sets cookies and records clicks and scrolling, with every piece of text masked. Microsoft may use what it collects for its own purposes, including advertising.',
      short: 'recordings',
      revision: 1,
    },
  },
  status: { lead: 'Your choice:', unanswered: 'By default:', none: 'nothing counted' },
  signal: 'Your browser sends a privacy signal, so every count is off here whatever you choose below.',
  noStorage: 'Your browser refuses storage, so no choice can be kept on this device.',
  choicesHash: CHOICES_HASH,
  // No earlier controls under the library's keys: the one answer the site can meet with no words mark is a refusal set
  // by hand through Plausible's flag, a refusal to the choices as the privacy page shows them.
  before: { bar: CHOICES_HASH, choices: CHOICES_HASH },
  bar: {
    heading: 'Cookies and analytics',
    sentence:
      'Manic Agency counts visits without cookies unless you reject all. Measurement, blog article ads and session recordings set cookies and run only if you allow them.',
    reject: 'Reject all',
    choose: 'Choose',
    accept: 'Accept all',
    chooseHeading: 'Choose what runs',
    chooseLine: 'Plausible, Google Analytics, Google AdSense and Microsoft Clarity never receive what you type into our contact or newsletter forms.',
    save: 'Save choices',
    hash: '4380434fa40724392c1a804c2d0f8d3e4946b032b5f299d94cc5f4f01c21f070',
    chooseHash: 'b18d973fbcaf0c605f097acff1602cdaa1f294b0f2929ce0499dbd6eaf39dc30',
  },
};
