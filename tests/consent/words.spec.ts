/**
 * The words' hashes and the configuration's rules. Each hash in src/lib/analytics/settings.ts is the SHA-256 of the
 * text an answer is given to (the library's `barText`, `chooseText` and `choicesText`), kept with the answer on the
 * device; this test computes them in CI and fails with the right values when a word changes. Nothing computes them on
 * a developer's machine. It needs no page, so it runs before the browser cases.
 */
import { expect, test } from '@playwright/test';
import { barText, choicesText, chooseText, PURPOSES, runningPurposes, scopeOf, sha256Hex } from '@framerslab/analytics-consent';
import { ANALYTICS_WORDS, PLAUSIBLE_ENDPOINT, PUBLIC_PATHS, TOKEN_PATHS, analyticsConfig } from '../../src/lib/analytics/settings';

/** Every id set, as production's build has them (made-up values: the configuration's shape is what counts here). */
const FULL = analyticsConfig({ plausibleDomain: 'manic.agency', ga4: 'G-TEST000000', clarity: 'testclarity' });

test.describe('the analytics words', () => {
  test('hold the hash of each text an answer is given to', async () => {
    expect(FULL).not.toBeNull();
    const purposes = runningPurposes(FULL!);
    expect(purposes).toEqual(PURPOSES);
    // A failure prints the three hashes these words have now, side by side: copy them into settings.ts.
    const now = {
      hash: await sha256Hex(barText(ANALYTICS_WORDS)),
      chooseHash: await sha256Hex(chooseText(ANALYTICS_WORDS, purposes)),
      choicesHash: await sha256Hex(choicesText(ANALYTICS_WORDS, purposes)),
    };
    expect({ hash: ANALYTICS_WORDS.bar.hash, chooseHash: ANALYTICS_WORDS.bar.chooseHash, choicesHash: ANALYTICS_WORDS.choicesHash }).toEqual(now);
  });

  test('name, for a site with no earlier answers under these keys, its own choices as the words an unmarked answer was given to', () => {
    expect(ANALYTICS_WORDS.before).toEqual({ bar: ANALYTICS_WORDS.choicesHash, choices: ANALYTICS_WORDS.choicesHash });
  });

  test('have a row with a revision for each purpose, each naming its vendor, and no PostHog anywhere', () => {
    const { count, measure, record } = ANALYTICS_WORDS.purposes;
    expect(count?.line).toMatch(/Plausible/);
    expect(measure?.line).toMatch(/Google Analytics/);
    expect(measure?.line).toMatch(/Google AdSense/);
    expect(record?.line).toMatch(/Microsoft Clarity/);
    for (const row of [count, measure, record]) expect(row?.revision).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(ANALYTICS_WORDS)).not.toMatch(/posthog/i);
    expect(scopeOf(FULL!, ANALYTICS_WORDS)).toBe('count:1:plausible;measure:2:ga4;record:1:clarity');
  });
});

test.describe('the analytics configuration', () => {
  test('is off when the build has no ids', () => {
    expect(analyticsConfig({})).toBeNull();
    expect(analyticsConfig({ plausibleDomain: ' ', ga4: '', clarity: null })).toBeNull();
  });

  test('refuses a build with some ids and not others: the words and their hashes are for the three purposes together', () => {
    expect(() => analyticsConfig({ plausibleDomain: 'manic.agency' })).toThrow(/all three/);
    expect(() => analyticsConfig({ plausibleDomain: 'manic.agency', ga4: 'G-TEST000000' })).toThrow(/all three/);
    expect(() => analyticsConfig({ ga4: 'G-TEST000000', clarity: 'testclarity' })).toThrow(/all three/);
  });

  test('counts on the open pages, posting straight to the shared instance, and runs no PostHog', () => {
    expect(FULL!.plausible).toEqual({ domain: 'manic.agency', script: '/js/stats.js', endpoint: PLAUSIBLE_ENDPOINT, where: 'open' });
    expect(PLAUSIBLE_ENDPOINT).toBe('https://analytics.manic.agency/api/event');
    expect(FULL!.posthog).toBeNull();
    expect(FULL!.scopeBefore).toBeNull();
  });

  test('lists every section as public, with no token address', () => {
    expect(TOKEN_PATHS).toEqual([]);
    for (const path of ['/', '/blog', '/projects', '/contact', '/privacy']) expect(PUBLIC_PATHS).toContain(path);
  });
});
