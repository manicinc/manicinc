/**
 * The analytics consent bar on the built site: the real-path cases of the shared library's suite (`consentSuite` from
 * @framerslab/analytics-consent/testing) against the site's pages, then the site's own cases and the bar's pictures.
 *
 * CI builds the static export with made-up ids (every layer runs) and serves out/ the way GitHub Pages does
 * (playwright.consent.config.ts). The suite answers Google's and Microsoft's hosts and the count's endpoint itself, so
 * nothing leaves the runner. No request reaches the bootstrap per visit (the page is served as built), so the
 * privacy-signal case sets navigator.globalPrivacyControl, which a browser sending Sec-GPC sets too.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { consentSuite } from '@framerslab/analytics-consent/testing';
import { ANALYTICS_WORDS, PLAUSIBLE_ENDPOINT } from '../../src/lib/analytics/settings';

const ORIGIN = 'http://127.0.0.1:4321/';

/**
 * Plausible's tracker sends nothing on 127.0.0.1 or under automation (navigator.webdriver), so the count cases run on a
 * stand-in served at the tracker's address: on load it posts one page view to its tag's data-api, unless Plausible's
 * own flag (plausible_ignore) is set, as the tracker does.
 */
const TRACKER_STAND_IN = [
  '(function(){var t=document.currentScript;',
  "try{if(window.localStorage.getItem('plausible_ignore')==='true')return}catch(e){}",
  "if(!t)return;fetch(t.getAttribute('data-api'),{method:'POST',headers:{'content-type':'text/plain'},keepalive:true,",
  "body:JSON.stringify({n:'pageview',u:location.href,d:t.getAttribute('data-domain')})}).catch(function(){})})();",
].join('');

async function standInTracker(page: Page): Promise<void> {
  await page.route('**/js/stats.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: TRACKER_STAND_IN }));
}

/** The vendors' hosts and the count, answered here so no case reaches them. */
async function answerVendors(page: Page): Promise<void> {
  await standInTracker(page);
  await page.route(PLAUSIBLE_ENDPOINT, (route) => route.fulfill({ status: 202, body: '' }));
  await page.route('https://www.googletagmanager.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.route(/^https:\/\/([a-z0-9-]+\.)*clarity\.ms\//, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
}

const bar = (page: Page) => page.locator('section[data-consent-bar]:visible');

test.describe('the shared suite', () => {
  test.beforeEach(async ({ page }) => {
    await standInTracker(page);
  });

  consentSuite({
    origin: ORIGIN,
    publicPage: '/',
    secondPublicPage: '/projects',
    // No accounts and no address that carries a token.
    appPage: null,
    tokenPage: null,
    words: ANALYTICS_WORDS,
    countEndpoint: PLAUSIBLE_ENDPOINT,
    // A yes stored when the answer's scope listed the count alone: measurement is unanswered under it.
    scopeCase: { stored: 'count:1:plausible', purpose: 'measure' },
    headerSignal: false,
  });
});

test.describe('the site', () => {
  test.beforeEach(async ({ page }) => {
    await answerVendors(page);
  });

  test('one bar: none of the earlier banners, and an answer writes none of their keys or cookies', async ({ page }) => {
    await page.goto(new URL('/', ORIGIN).toString());
    await expect(bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.reject, exact: true })).toBeVisible();
    await expect(page.locator('section[data-consent-bar]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: /essential only|customi[sz]e|manage cookies|cookie settings/i })).toHaveCount(0);
    await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.reject, exact: true }).click();
    await expect(bar(page)).toHaveCount(0);
    await page.goto(new URL('/blog', ORIGIN).toString());
    await page.waitForTimeout(500);
    const keys = await page.evaluate(() => Object.keys(localStorage));
    expect(keys.filter((k) => /cookie[-_]?consent|cookie_preferences/i.test(k))).toEqual([]);
    const cookies = (await page.context().cookies()).map((c) => c.name);
    expect(cookies.filter((n) => /^manic_/.test(n))).toEqual([]);
  });

  test('the footer control "Analytics choices" is a plain link to the privacy page\'s choices on every page, with the line under it', async ({ page }) => {
    for (const path of ['/', '/projects', '/blog', '/contact', '/privacy']) {
      await page.goto(new URL(path, ORIGIN).toString(), { waitUntil: 'domcontentloaded' });
      const footer = page.locator('footer.site-footer');
      const link = footer.getByRole('link', { name: ANALYTICS_WORDS.legend, exact: true });
      await expect(link, path).toHaveCount(1);
      await expect(link, path).toHaveAttribute('href', '/privacy#analytics-choices');
      await expect(footer.locator('[data-analytics-choice-status]'), path).toHaveText(
        `${ANALYTICS_WORDS.status.unanswered} ${ANALYTICS_WORDS.purposes.count!.short}`,
      );
    }
    // a full load, so the bootstrap decides again on the privacy page
    await page.goto(new URL('/', ORIGIN).toString());
    await page.evaluate(() => {
      (window as Window & { __fence?: number }).__fence = 1;
    });
    const loaded = page.waitForEvent('load');
    await page.locator('footer.site-footer').getByRole('link', { name: ANALYTICS_WORDS.legend, exact: true }).click();
    await loaded;
    expect(await page.evaluate(() => (window as Window & { __fence?: number }).__fence)).toBeUndefined();
    await expect(page.getByRole('group', { name: ANALYTICS_WORDS.legend })).toBeVisible();
  });

  test('the privacy page names each purpose, its vendor and its role, the signal and the footer control, and is dated the release day', async ({ page }) => {
    await page.goto(new URL('/privacy', ORIGIN).toString());
    const section = page.locator('section#cookies');
    for (const words of [
      'Plausible',
      'Google Analytics',
      'Microsoft Clarity',
      'processor',
      'independent controller',
      'Global Privacy Control',
      'Do Not Track',
      'Analytics choices',
      '_ga',
      '_clck',
      'plausible_ignore',
    ]) {
      await expect(section, words).toContainText(words);
    }
    await expect(section).not.toContainText('PostHog');
    await expect(page.getByText('Effective 13 December 2026')).toBeVisible();
    const choices = page.getByRole('group', { name: ANALYTICS_WORDS.legend });
    await expect(choices.getByRole('switch')).toHaveCount(3);
    await expect(choices.getByText(ANALYTICS_WORDS.purposes.necessary.state, { exact: true })).toBeVisible();
  });

  test('the served HTML carries no Google or Microsoft script tag; only the bootstrap and the site\'s own tracker copy', async ({ request }) => {
    for (const path of ['/', '/projects', '/privacy']) {
      const html = await (await request.get(new URL(path, ORIGIN).toString())).text();
      expect(html, path).not.toMatch(/<script[^>]+src="https:\/\/(www\.googletagmanager\.com|[a-z0-9.-]*clarity\.ms)/);
      expect(html, path).toMatch(/<script[^>]*data-analytics=""/);
      expect(html, path).toMatch(/<body[^>]*data-clarity-mask="True"/);
    }
  });

  test('the contact form sends with no analytics answer and after Reject all', async ({ page }) => {
    await page.goto(new URL('/contact', ORIGIN).toString());
    const send = page.getByRole('button', { name: /transmit message/i });
    await expect(send).toBeEnabled();
    await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.reject, exact: true }).click();
    await expect(send).toBeEnabled();
    await expect(page.getByText(/cookies required/i)).toHaveCount(0);
  });
});

/** Where the pictures go; CI uploads the folder as an artifact for the pull request. */
const PICTURES = process.env.CONSENT_SHOTS_DIR || 'consent-pictures';

test.describe('pictures of the bar', () => {
  for (const look of ['light', 'dark'] as const) {
    for (const width of [390, 1440]) {
      test(`the bar at ${width} px, ${look}`, async ({ browser }) => {
        mkdirSync(PICTURES, { recursive: true });
        const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, serviceWorkers: 'block' });
        const page = await context.newPage();
        await answerVendors(page);
        await page.addInitScript((theme) => localStorage.setItem('theme', theme), look);
        await page.goto(new URL('/', ORIGIN).toString());
        await expect(page.locator('html')).toHaveClass(new RegExp(look));
        await expect(bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.accept, exact: true })).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: join(PICTURES, `bar-${width}-${look}.jpg`), type: 'jpeg', quality: 80 });
        await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.choose, exact: true }).click();
        await expect(page.getByRole('region', { name: ANALYTICS_WORDS.bar.chooseHeading })).toBeVisible();
        await page.screenshot({ path: join(PICTURES, `choose-${width}-${look}.jpg`), type: 'jpeg', quality: 80 });
        await page.goto(new URL('/privacy#analytics-choices', ORIGIN).toString());
        await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.reject, exact: true }).click();
        await page.getByRole('group', { name: ANALYTICS_WORDS.legend }).scrollIntoViewIfNeeded();
        await page.screenshot({ path: join(PICTURES, `privacy-choices-${width}-${look}.jpg`), type: 'jpeg', quality: 80 });
        await context.close();
      });
    }
  }
});
