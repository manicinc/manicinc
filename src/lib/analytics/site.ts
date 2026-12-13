/**
 * The site's analytics as this build runs it: the library's configuration made from the ids in the build's
 * environment, the purposes it runs and the scope an answer given on these pages is given to. The site is a static
 * export, so these are read once, at build, from CI's repository variables (MANIC_PLAUSIBLE_DOMAIN, MANIC_GA4_ID,
 * MANIC_CLARITY_ID). A build with none of them (a local build) runs no analytics and shows no bar.
 *
 * Server only: the root layout and the privacy page read it while they render at build.
 *
 * @module lib/analytics/site
 */
import 'server-only';
import { runningPurposes, scopeOf, type AnalyticsConfig, type Purpose } from '@framerslab/analytics-consent';
import { ANALYTICS_WORDS, analyticsConfig } from './settings';

export interface SiteAnalytics {
  config: AnalyticsConfig;
  purposes: readonly Purpose[];
  scope: string;
}

function read(): SiteAnalytics | null {
  const config = analyticsConfig({
    plausibleDomain: process.env.MANIC_PLAUSIBLE_DOMAIN,
    ga4: process.env.MANIC_GA4_ID,
    clarity: process.env.MANIC_CLARITY_ID,
  });
  if (config === null) return null;
  return { config, purposes: runningPurposes(config), scope: scopeOf(config, ANALYTICS_WORDS) };
}

export const SITE_ANALYTICS: SiteAnalytics | null = read();
