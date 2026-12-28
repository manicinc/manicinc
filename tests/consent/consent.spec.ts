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
    // The count's endpoint answered for every case, so no case reaches the live instance; a case that counts events
    // registers its own route later, which takes precedence.
    await page.route(PLAUSIBLE_ENDPOINT, (route) => route.fulfill({ status: 202, body: '' }));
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
      // a tap target 44 px tall, like the bar's keys
      expect((await link.boundingBox())?.height ?? 0, path).toBeGreaterThanOrEqual(44);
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
      'Google AdSense',
      'ca-pub-2980736763694584',
      'Third-party vendors, including Google, use cookies',
      'prior visits to this website or other websites',
      'advertising cookies enables it and its partners to serve ads',
      'Google Ads Settings',
      'My Ad Center',
      'www.aboutads.info/choices',
      'Microsoft Clarity',
      'processor',
      'independent controller',
      'Global Privacy Control',
      'Do Not Track',
      'Analytics choices',
      '_ga',
      '_clck',
      'plausible_ignore',
      'EmailOctopus',
      'reCAPTCHA',
      'The form loads only when you click or tap into its email field, type in it, or press its button.',
    ]) {
      await expect(section, words).toContainText(words);
    }
    await expect(section).not.toContainText('PostHog');
    await expect(section.locator('a[href="https://adssettings.google.com"]')).toHaveCount(1);
    await expect(section.locator('a[href="https://myadcenter.google.com"]')).toHaveCount(1);
    await expect(section.locator('a[href="https://www.aboutads.info/choices/"]')).toHaveCount(1);
    await expect(page.getByText('Effective 14 December 2026')).toBeVisible();
    const choices = page.getByRole('group', { name: ANALYTICS_WORDS.legend });
    await expect(choices.getByRole('switch')).toHaveCount(3);
    await expect(choices.getByText(ANALYTICS_WORDS.purposes.necessary.state, { exact: true })).toBeVisible();
  });

  test('the served HTML carries no Google or Microsoft script tag; only the bootstrap and the site\'s own tracker copy', async ({ request }) => {
    for (const path of ['/', '/about', '/editorial-policy', '/projects', '/privacy', '/blog', '/blog/tutorials/building-magiclogger-and-magic']) {
      const response = await request.get(new URL(path, ORIGIN).toString());
      expect(response.ok(), `${path} returned HTTP ${response.status()}`).toBe(true);
      const html = await response.text();
      expect(html, path).not.toMatch(/<script[^>]+src="https:\/\/(www\.googletagmanager\.com|pagead2\.googlesyndication\.com|[a-z0-9.-]*clarity\.ms)/);
      expect(html, path).toMatch(/<script[^>]*data-analytics=""/);
      expect(html, path).toMatch(/<body[^>]*data-clarity-mask="True"/);
    }
  });

  test('the contact form sends with no analytics answer and after Reject all', async ({ page }) => {
    // Web3Forms answered here: the message reaches the form's endpoint, under the page's own policy, and goes no further.
    const sent: string[] = [];
    await page.route('https://api.web3forms.com/submit', async (route) => {
      sent.push(route.request().method());
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
    });
    await page.goto(new URL('/contact', ORIGIN).toString());
    const form = page.locator('form.contact-form');
    const send = form.getByRole('button', { name: /transmit message/i });
    const fill = async () => {
      await form.locator('input[type="text"]').first().fill('Test Person');
      await form.locator('input[type="email"]').fill('test@example.com');
      await form.locator('textarea').fill('A message long enough to pass the form check.');
    };
    // no answer yet: the bar is open
    await expect(bar(page)).toHaveCount(1);
    await fill();
    await expect(send).toBeEnabled();
    await send.click();
    await expect(form.getByText(/Message sent successfully/)).toBeVisible();
    expect(sent).toEqual(['POST']);
    // after Reject all
    await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.reject, exact: true }).click();
    await fill();
    await send.click();
    await expect.poll(() => sent.length).toBe(2);
    await expect(page.getByText(/cookies required/i)).toHaveCount(0);
  });

  test('a message being written survives Accept all: the page does not reload under it, and the answer is kept', async ({ page }) => {
    await page.goto(new URL('/contact', ORIGIN).toString());
    const form = page.locator('form.contact-form');
    const draft = 'A message I am in the middle of writing, not sent yet.';
    await form.locator('textarea').fill(draft);
    await page.evaluate(() => {
      (window as Window & { __kept?: number }).__kept = 1;
    });
    await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.accept, exact: true }).click();
    await expect(bar(page)).toHaveCount(0);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => (window as Window & { __kept?: number }).__kept)).toBe(1);
    await expect(form.locator('textarea')).toHaveValue(draft);
    expect(await page.evaluate(() => localStorage.getItem('analytics_consent_purposes'))).toBe('count,measure,record');
  });

  test('nothing fixed on the page covers the bar\'s keys at 390 px, scrolled, on a page and a post', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    await answerVendors(page);
    for (const path of ['/', '/blog/tutorials/building-magiclogger-and-magic']) {
      await page.goto(new URL(path, ORIGIN).toString());
      await expect(bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.accept, exact: true })).toBeVisible();
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(800);
      // every key answers a tap anywhere along it: five points from end to end
      const covered = await page.evaluate(() => {
        const out: string[] = [];
        for (const key of document.querySelectorAll<HTMLElement>('section[data-consent-bar] .ac-key')) {
          const r = key.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          for (const f of [0.04, 0.25, 0.5, 0.75, 0.96]) {
            const x = r.left + r.width * f;
            const y = r.top + r.height / 2;
            const hit = document.elementFromPoint(x, y);
            if (!hit || !key.contains(hit)) out.push(`${(key.textContent || '').trim()} at ${Math.round(x)},${Math.round(y)}: ${hit ? hit.tagName.toLowerCase() + '.' + String(hit.className).slice(0, 60) : 'nothing'}`);
          }
        }
        return out;
      });
      expect(covered, path).toEqual([]);
    }
    await context.close();
  });

  test('a refusal given in the earlier banner carries as a refusal of everything: no count, no bar, the earlier keys and cookies cleared', async ({ page }) => {
    let events = 0;
    await page.route(PLAUSIBLE_ENDPOINT, async (route) => {
      events += 1;
      await route.fulfill({ status: 202, body: '' });
    });
    // the earlier banner's "Essential only", as it stored it, and the cookies it and the vendors set
    await page.context().addCookies(
      ['manic_consent', 'manic_functional', '_ga', '_ga_TEST', '_clck', '_clsk'].map((name) => ({ name, value: '1', url: ORIGIN })),
    );
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded') !== null) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('manic_cookie_consent', JSON.stringify({ preferences: { essential: true, analytics: false, functional: false, marketing: false }, version: '1.0', timestamp: 1 }));
    });
    await page.goto(new URL('/', ORIGIN).toString());
    await expect(page.locator('footer.site-footer [data-analytics-choice-status]')).toHaveText(`${ANALYTICS_WORDS.status.lead} ${ANALYTICS_WORDS.status.none}`);
    await page.waitForTimeout(800);
    await expect(page.locator('section[data-consent-bar]')).toHaveCount(0);
    expect(events).toBe(0);
    expect(await page.evaluate(() => localStorage.getItem('plausible_ignore'))).toBe('true');
    expect(await page.evaluate(() => localStorage.getItem('manic_cookie_consent'))).toBeNull();
    const left = (await page.context().cookies()).map((c) => c.name).filter((n) => /^(manic_|_ga|_cl)/.test(n));
    expect(left).toEqual([]);
    // the choices on the privacy page open with every switch off
    await page.goto(new URL('/privacy#analytics-choices', ORIGIN).toString());
    const choices = page.getByRole('group', { name: ANALYTICS_WORDS.legend });
    await expect(choices.getByRole('switch', { name: ANALYTICS_WORDS.purposes.count!.label })).toHaveAttribute('aria-checked', 'false');
  });

  test('an earlier yes carries nothing: the count runs by default, measurement and recordings wait for the new bar', async ({ page }) => {
    const asked: string[] = [];
    await page.route('https://www.googletagmanager.com/**', async (route) => {
      asked.push('google');
      await route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    });
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded') !== null) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('manic_cookie_consent', JSON.stringify({ preferences: { essential: true, analytics: true, functional: true, marketing: true }, version: '1.0', timestamp: 1 }));
    });
    await page.goto(new URL('/', ORIGIN).toString());
    await expect(bar(page)).toHaveCount(1);
    await page.waitForTimeout(800);
    expect(asked).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('plausible_ignore'))).toBeNull();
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
