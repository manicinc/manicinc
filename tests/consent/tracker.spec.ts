/**
 * The site's own copy of Plausible's tracker (public/js/stats.js), as it ships, on the built site: the other consent
 * tests replace it with a stand-in, so this file is where the real script runs.
 *
 * The tracker sends nothing on 127.0.0.1 or under automation, so the browser reaches the test server as manic.test (a
 * host-resolver rule) and the page sets Plausible's own test flag (window.__plausible). The shared instance's event
 * address is answered here, so nothing leaves the runner.
 */
import { expect, test, type Page } from '@playwright/test';
import { ANALYTICS_WORDS, PLAUSIBLE_ENDPOINT } from '../../src/lib/analytics/settings';

test.use({ launchOptions: { args: ['--host-resolver-rules=MAP manic.test 127.0.0.1'] } });

const ORIGIN = 'http://manic.test:4321/';

type Sent = { n: string; u: string; d: string };

async function recordEvents(page: Page): Promise<Sent[]> {
  const sent: Sent[] = [];
  await page.route(PLAUSIBLE_ENDPOINT, async (route) => {
    try {
      sent.push(JSON.parse(route.request().postData() || '{}') as Sent);
    } catch {
      sent.push({ n: 'unreadable', u: '', d: '' });
    }
    await route.fulfill({ status: 202, body: 'ok' });
  });
  await page.addInitScript(() => {
    (window as Window & { __plausible?: boolean }).__plausible = true;
  });
  return sent;
}

test('the shipped tracker counts a first visit under the site\'s name, then nothing after Reject all: no page view on a move, no engagement on leaving', async ({ page }) => {
  const sent = await recordEvents(page);
  await page.goto(ORIGIN);
  await expect.poll(() => sent.filter((e) => e.n === 'pageview').length).toBe(1);
  expect(sent[0].d).toBe('manic.agency');
  expect(sent[0].u.startsWith(ORIGIN)).toBe(true);

  await page.locator('section[data-consent-bar]:visible').getByRole('button', { name: ANALYTICS_WORDS.bar.reject, exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('plausible_ignore'))).toBe('true');
  const before = sent.length;

  // a move inside the site, as the router makes it, and the page hidden, which is when the tracker sends engagement
  await page.evaluate(() => {
    history.pushState({}, '', '/projects');
    window.dispatchEvent(new PopStateEvent('popstate'));
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1500);
  expect(sent.slice(before)).toEqual([]);

  // the next page loads no tracker at all
  await page.goto(new URL('/blog', ORIGIN).toString());
  await page.waitForTimeout(1000);
  expect(sent.slice(before)).toEqual([]);
  expect(await page.evaluate(() => document.querySelector('script[src="/js/stats.js"]') === null)).toBe(true);
});
