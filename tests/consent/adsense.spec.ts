/**
 * Consent-gated Google AdSense on long-form non-synthetic blog articles (`/blog/[category]/[slug]`):
 * - Agency, showcase, legal, index, and synthetic persona routes (`/`, `/about`, `/editorial-policy`, `/blog`,
 *   `/blog/[category]`, `/blog/synthetic/*`, `/projects`, `/process`, `/team`, `/contact`, `/privacy`) load zero
 *   AdSense scripts and render zero `.adsbygoogle` units even after affirmative measurement consent is stored.
 * - Blog articles load zero AdSense scripts before consent, after Reject all, under Global Privacy Control
 *   (`navigator.globalPrivacyControl === true`), under Do Not Track (`navigator.doNotTrack === '1'`), or under an
 *   older `measure:1:ga4` consent scope that predates the AdSense disclosure.
 * - After affirmative `measure` consent on an eligible blog article, `adsbygoogle.js?client=ca-pub-2980736763694584`
 *   loads once with measurable slot width (`offsetWidth > 0`), reveals the 14 px `Advertisement` label when
 *   `data-ad-status` is `filled`, collapses `<aside>` to `display: none` when `unfilled` or blocked, and disarms
 *   cleanly if consent is withdrawn.
 */
import { expect, test, type Page } from '@playwright/test';
import {
  ANALYTICS_WORDS,
  BLOG_ADSENSE_CLIENT,
  BLOG_ADSENSE_SLOT,
  PLAUSIBLE_ENDPOINT,
  analyticsConfig,
} from '../../src/lib/analytics/settings';
import { scopeOf } from '@framerslab/analytics-consent';

const ORIGIN = 'http://127.0.0.1:4321/';
const ARTICLE_PATH = '/blog/tutorials/contribute';
const SYNTHETIC_ARTICLE_PATH = '/blog/synthetic/ai-sociopaths';
const ADSENSE_SCRIPT_URL = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${BLOG_ADSENSE_CLIENT}`;
const CURRENT_SCOPE = scopeOf(
  analyticsConfig({ plausibleDomain: 'manic.agency', ga4: 'G-TEST000000', clarity: 'testclarity' })!,
  ANALYTICS_WORDS,
);

const ADS_HOSTS = /(^|\.)(googlesyndication\.com|doubleclick\.net|adtrafficquality\.google|adservice\.google\.com)$/;

/**
 * Stand-in for `adsbygoogle.js`: inspects each queued `<ins class="adsbygoogle">` as Google's script does. If the
 * slot's `offsetWidth` is 0 when `push({})` runs (for example, an ancestor hidden with `display: none`), it records
 * `zero-width` instead of filling, matching `adsbygoogle.js`'s `availableWidth=0` refusal.
 */
function adsenseStandIn(outcome: 'filled' | 'unfilled'): string {
  return [
    '(function(){',
    'function handle(){',
    '  var slots=document.querySelectorAll("ins.adsbygoogle:not([data-adsbygoogle-status])");',
    '  for(var i=0;i<slots.length;i++){',
    '    var el=slots[i];',
    '    var w=el.offsetWidth;',
    '    el.setAttribute("data-measured-width",String(w));',
    '    el.setAttribute("data-adsbygoogle-status","done");',
    `    if("${outcome}"==="filled"&&w>0){`,
    '      var box=document.createElement("div");',
    '      box.style.height="120px";',
    '      box.style.width="100%";',
    '      box.textContent="Test Ad Creative";',
    '      el.appendChild(box);',
    '      el.setAttribute("data-ad-status","filled");',
    '    }else{',
    '      el.setAttribute("data-ad-status",w>0?"unfilled":"zero-width");',
    '    }',
    '  }',
    '}',
    'var q=window.adsbygoogle||[];',
    'if(Array.isArray(q)){for(var j=0;j<q.length;j++)handle();}',
    'window.adsbygoogle={push:function(){handle();},loaded:true};',
    '})();',
  ].join('');
}

async function stubBaseVendors(page: Page): Promise<{ adRequests: string[] }> {
  const adRequests: string[] = [];
  page.on('request', (req) => {
    const host = new URL(req.url()).hostname;
    if (ADS_HOSTS.test(host)) adRequests.push(req.url());
  });
  await page.route('**/js/stats.js', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
  await page.route(PLAUSIBLE_ENDPOINT, (route) => route.fulfill({ status: 202, body: '' }));
  await page.route('https://www.googletagmanager.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
  await page.route(/^https:\/\/([a-z0-9-]+\.)*clarity\.ms\//, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
  await page.route('https://giscus.app/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '' }),
  );
  return { adRequests };
}

const bar = (page: Page) => page.locator('section[data-consent-bar]:visible');

async function acceptConsentAndVerifyStored(page: Page): Promise<void> {
  await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.accept, exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('analytics_consent_purposes')).catch(() => null))
    .toBe('count,measure,record');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('analytics_consent_scope')).catch(() => null))
    .toBe(CURRENT_SCOPE);
  await page.waitForLoadState('load');
  await expect(bar(page)).toHaveCount(0);
}

test.describe('blog article Google AdSense gating and collapse', () => {
  test('agency, legal, blog index, and synthetic routes stay 100% ad-free even after measurement consent is persisted', async ({ page }) => {
    const { adRequests } = await stubBaseVendors(page);
    await page.route('https://pagead2.googlesyndication.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: adsenseStandIn('filled') }),
    );

    await page.goto(new URL('/', ORIGIN).toString());
    await acceptConsentAndVerifyStored(page);

    for (const path of [
      '/',
      '/about',
      '/editorial-policy',
      '/blog',
      '/blog/research',
      SYNTHETIC_ARTICLE_PATH,
      '/projects',
      '/projects/ai/domainhq',
      '/process',
      '/team',
      '/contact',
      '/privacy',
    ]) {
      await page.goto(new URL(path, ORIGIN).toString(), { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => localStorage.getItem('analytics_consent_purposes')), path).toBe(
        'count,measure,record',
      );
      await expect(page.locator('ins.adsbygoogle'), path).toHaveCount(0);
      await expect(page.locator('[data-blog-adsense]'), path).toHaveCount(0);
      await expect(page.locator('script[src*="adsbygoogle.js"]'), path).toHaveCount(0);
    }
    expect(adRequests).toEqual([]);
  });

  test('blog articles load no AdSense script before consent or after Reject all', async ({ page }) => {
    const { adRequests } = await stubBaseVendors(page);
    await page.route('https://pagead2.googlesyndication.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: adsenseStandIn('filled') }),
    );

    await page.goto(new URL(ARTICLE_PATH, ORIGIN).toString());
    await expect(bar(page)).toHaveCount(1);
    await page.waitForTimeout(600);
    expect(adRequests).toEqual([]);
    await expect(page.locator('ins.adsbygoogle')).toHaveCount(0);

    await bar(page).getByRole('button', { name: ANALYTICS_WORDS.bar.reject, exact: true }).click();
    await expect(bar(page)).toHaveCount(0);
    await page.waitForTimeout(600);
    expect(adRequests).toEqual([]);
    await expect(page.locator('ins.adsbygoogle')).toHaveCount(0);
  });

  test('Global Privacy Control and Do Not Track suppress AdSense even when localStorage holds a prior yes', async ({ browser }) => {
    for (const signal of ['gpc', 'dnt'] as const) {
      const context = await browser.newContext({ serviceWorkers: 'block' });
      const page = await context.newPage();
      const { adRequests } = await stubBaseVendors(page);
      await page.route('https://pagead2.googlesyndication.com/**', (route) =>
        route.fulfill({ status: 200, contentType: 'text/javascript', body: adsenseStandIn('filled') }),
      );
      await page.addInitScript(
        ([mode, scope]) => {
          localStorage.setItem('analytics_consent_purposes', 'count,measure,record');
          localStorage.setItem('analytics_consent_scope', scope);
          if (mode === 'gpc') {
            Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', {
              get: () => true,
              configurable: true,
            });
          } else {
            Object.defineProperty(Navigator.prototype, 'doNotTrack', {
              get: () => '1',
              configurable: true,
            });
          }
        },
        [signal, CURRENT_SCOPE] as const,
      );

      await page.goto(new URL(ARTICLE_PATH, ORIGIN).toString());
      await page.waitForTimeout(600);
      expect(adRequests, signal).toEqual([]);
      await expect(page.locator('ins.adsbygoogle'), signal).toHaveCount(0);
      await context.close();
    }
  });

  test('a stored measure:1:ga4 yes from before the AdSense revision loads no AdSense until re-accepted', async ({ page }) => {
    const { adRequests } = await stubBaseVendors(page);
    await page.route('https://pagead2.googlesyndication.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: adsenseStandIn('filled') }),
    );
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded-v1') !== null) return;
      sessionStorage.setItem('seeded-v1', '1');
      localStorage.setItem('analytics_consent_purposes', 'count,measure,record');
      localStorage.setItem('analytics_consent_scope', 'count:1:plausible;measure:1:ga4;record:1:clarity');
    });

    await page.goto(new URL(ARTICLE_PATH, ORIGIN).toString());
    await expect(bar(page)).toHaveCount(1);
    await page.waitForTimeout(600);
    expect(adRequests).toEqual([]);
    await expect(page.locator('ins.adsbygoogle')).toHaveCount(0);
  });

  test('Accept all on a blog article loads adsbygoogle.js with measurable width, renders 14 px Advertisement label, and disarms on withdrawal', async ({ page }) => {
    const { adRequests } = await stubBaseVendors(page);
    await page.route('https://pagead2.googlesyndication.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: adsenseStandIn('filled') }),
    );

    await page.goto(new URL(ARTICLE_PATH, ORIGIN).toString());
    await acceptConsentAndVerifyStored(page);

    const aside = page.locator('aside[data-blog-adsense="filled"]');
    await expect(aside).toBeVisible();
    expect(adRequests).toEqual([ADSENSE_SCRIPT_URL]);

    const ins = aside.locator('ins.adsbygoogle');
    await expect(ins).toHaveAttribute('data-ad-client', BLOG_ADSENSE_CLIENT);
    await expect(ins).toHaveAttribute('data-ad-slot', BLOG_ADSENSE_SLOT);
    await expect(ins).toHaveAttribute('data-ad-format', 'auto');
    await expect(ins).toHaveAttribute('data-full-width-responsive', 'true');
    const measuredWidth = Number(await ins.getAttribute('data-measured-width'));
    expect(measuredWidth).toBeGreaterThan(200);

    const label = aside.locator('.blog-adsense-label');
    await expect(label).toHaveText('Advertisement');
    await expect(label).toBeVisible();
    const metrics = await aside.evaluate((el) => {
      const lbl = el.querySelector<HTMLElement>('.blog-adsense-label')!;
      const slot = el.querySelector<HTMLElement>('ins.adsbygoogle')!;
      return {
        fontSize: parseFloat(getComputedStyle(lbl).fontSize),
        labelBottom: lbl.getBoundingClientRect().bottom,
        slotTop: slot.getBoundingClientRect().top,
      };
    });
    expect(metrics.fontSize).toBeGreaterThanOrEqual(14);
    expect(metrics.labelBottom).toBeLessThanOrEqual(metrics.slotTop + 1);

    // Simulate consent withdrawal in-tab and verify immediate unmount + script removal
    await page.evaluate(() => {
      localStorage.setItem('analytics_consent_purposes', 'count');
      window.dispatchEvent(new Event('analytics-consent:choice'));
    });
    await expect(page.locator('[data-blog-adsense]')).toHaveCount(0);
    await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(0);
  });

  test('unfilled inventory and blocked AdSense scripts both collapse the <aside> cleanly to display: none', async ({ browser }) => {
    for (const scenario of ['unfilled', 'blocked'] as const) {
      const context = await browser.newContext({ serviceWorkers: 'block' });
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      await stubBaseVendors(page);
      await page.route('https://pagead2.googlesyndication.com/**', (route) =>
        scenario === 'unfilled'
          ? route.fulfill({ status: 200, contentType: 'text/javascript', body: adsenseStandIn('unfilled') })
          : route.abort(),
      );
      await page.addInitScript((scope) => {
        localStorage.setItem('analytics_consent_purposes', 'count,measure');
        localStorage.setItem('analytics_consent_scope', scope);
      }, CURRENT_SCOPE);

      await page.goto(new URL(ARTICLE_PATH, ORIGIN).toString());
      const aside = page.locator('aside[data-blog-adsense="none"]');
      await expect(aside, scenario).toHaveCount(1);
      await expect(aside, scenario).toBeHidden();
      const display = await aside.evaluate((el) => getComputedStyle(el).display);
      expect(display, scenario).toBe('none');
      expect(pageErrors, scenario).toEqual([]);
      await context.close();
    }
  });
});
