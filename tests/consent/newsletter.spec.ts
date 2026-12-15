/**
 * The newsletter form on the built site. EmailOctopus runs the form, and its script brings Google reCAPTCHA, so neither
 * loads, and no preconnect points at them, until the visitor acts on the form itself: clicking or tapping into its
 * email field, typing in it, or pressing its button. Seeing the section, scrolling, clicking elsewhere or moving the
 * keyboard focus through it loads nothing. The same act loads the form under a privacy signal, since the visitor asked
 * for it.
 *
 * CI builds the export with a made-up form id (NEXT_PUBLIC_EMAILOCTOPUS_FORM_ID) and serves out/ the way GitHub Pages
 * does (playwright.consent.config.ts). EmailOctopus's host is answered here with a stand-in for its form script, which
 * draws a form that posts to the same host, so nothing leaves the runner.
 */
import { expect, test, type Page } from '@playwright/test';
import { PLAUSIBLE_ENDPOINT } from '../../src/lib/analytics/settings';

const ORIGIN = 'http://127.0.0.1:4321/';

/** The hosts the newsletter form reaches once it loads: EmailOctopus's and the reCAPTCHA it brings. */
const FORM_HOSTS = /(^|\.)(eocampaign1\.com|emailoctopus\.com|google\.com|gstatic\.com|recaptcha\.net)$/;

/**
 * A stand-in for https://eocampaign1.com/form/<id>.js: it draws, beside its own tag, a form with an email field that
 * posts to EmailOctopus's host and then shows EmailOctopus's success message. The field's type is a parameter, since
 * the markup of EmailOctopus's real form is not pinned here.
 */
const formStandIn = (fieldType = 'email') => [
  '(function(){var s=document.currentScript;if(!s)return;var f=document.createElement("form");',
  'f.className="emailoctopus-form";',
  `f.innerHTML='<input type="${fieldType}" name="field_0" aria-label="EmailOctopus email"><button type="submit">EmailOctopus subscribe</button>';`,
  'f.addEventListener("submit",function(e){e.preventDefault();',
  'fetch("https://eocampaign1.com/form/"+s.getAttribute("data-form")+"/submit",{method:"POST",',
  'headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams(new FormData(f)).toString()})',
  '.then(function(){var m=document.createElement("p");m.className="emailoctopus-success-message";',
  'm.textContent="Thanks for subscribing";f.replaceWith(m)})});',
  's.parentNode.insertBefore(f,s.nextSibling)})();',
].join('');

/** Every request to a form host, and the bodies posted to EmailOctopus's submit address. */
async function watchFormHosts(page: Page): Promise<{ requested: string[]; posted: string[] }> {
  const requested: string[] = [];
  const posted: string[] = [];
  page.on('request', (req) => {
    const host = new URL(req.url()).hostname;
    if (FORM_HOSTS.test(host)) requested.push(req.url());
  });
  // The count runs by default; its tracker copy and endpoint are answered so nothing reaches the live instance.
  await page.route('**/js/stats.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.route(PLAUSIBLE_ENDPOINT, (route) => route.fulfill({ status: 202, body: '' }));
  await page.route('https://eocampaign1.com/**', async (route) => {
    const url = route.request().url();
    if (/\/form\/[^/]+\.js$/.test(url)) {
      await route.fulfill({ status: 200, contentType: 'text/javascript', body: formStandIn() });
      return;
    }
    if (route.request().method() === 'POST') posted.push(route.request().postData() ?? '');
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await page.route(/^https:\/\/([a-z0-9-]+\.)*(emailoctopus\.com|google\.com|gstatic\.com|recaptcha\.net)\//, (route) =>
    route.fulfill({ status: 204, body: '' }),
  );
  return { requested, posted };
}

/** Scrolls until the newsletter section is on screen (the home page mounts it lower down), then waits there. */
async function reachSection(page: Page) {
  const section = page.locator('#newsletter-section');
  for (let i = 0; i < 40 && (await section.count()) === 0; i += 1) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(150);
  }
  await expect(section).toHaveCount(1);
  await section.scrollIntoViewIfNeeded();
  return section;
}

const field = (page: Page) => page.locator('#newsletter-section').getByRole('textbox', { name: 'Email address', exact: true });
const button = (page: Page) => page.locator('#newsletter-section').getByRole('button', { name: 'Subscribe', exact: true });

for (const path of ['/', '/newsletter']) {
  test(`${path}: the newsletter section loads no form script, reCAPTCHA or preconnect until the visitor acts on the form`, async ({ page, request }) => {
    const html = await (await request.get(new URL(path, ORIGIN).toString())).text();
    expect(html, 'served HTML').not.toMatch(/<link[^>]+href="https:\/\/(eocampaign1\.com|[a-z0-9.-]*emailoctopus\.com)/);
    expect(html, 'served HTML').not.toMatch(/<script[^>]+src="https:\/\/(eocampaign1\.com|[a-z0-9.-]*emailoctopus\.com)/);

    const { requested } = await watchFormHosts(page);
    await page.goto(new URL(path, ORIGIN).toString());
    const section = await reachSection(page);

    // The site's own field and button, and one line that names the provider and links the privacy page.
    await expect(field(page)).toBeVisible();
    await expect(button(page)).toBeVisible();
    const line = section.locator('p', { hasText: 'EmailOctopus' });
    await expect(line).toHaveCount(1);
    await expect(line.locator('a[href="/privacy"]')).toHaveCount(1);
    // Neither the section nor the page around it denies the sharing that the line above discloses.
    await expect(page.locator('body')).not.toContainText(/(no|zero) third-party (data )?sharing/i);

    // Seeing it, scrolling past it and clicking elsewhere on the page are not asking for the form.
    await section.getByRole('heading', { level: 2 }).first().click();
    await page.mouse.wheel(0, 400);
    await page.mouse.wheel(0, -400);
    await page.waitForTimeout(6000);
    expect(requested, 'requests to the form hosts before the visitor acted').toEqual([]);
    await expect(page.locator('script[src*="eocampaign1.com"]')).toHaveCount(0);
    await expect(page.locator('link[href*="eocampaign1.com"], link[href*="emailoctopus.com"]')).toHaveCount(0);
  });
}

test('typing in the field loads EmailOctopus\'s form with the address typed, and the form sends it', async ({ page }) => {
  const { requested, posted } = await watchFormHosts(page);
  await page.goto(new URL('/newsletter', ORIGIN).toString());
  await reachSection(page);
  const formScript = page.waitForRequest(/^https:\/\/eocampaign1\.com\/form\/[^/]+\.js$/);
  await field(page).fill('reader@example.com');
  await formScript;

  const theirs = page.locator('#newsletter-section form.emailoctopus-form');
  await expect(theirs).toBeVisible();
  await expect(theirs.locator('input[type="email"]')).toHaveValue('reader@example.com');
  await expect(field(page)).toHaveCount(0);
  await theirs.getByRole('button', { name: 'EmailOctopus subscribe' }).click();
  await expect(page.locator('#newsletter-section .emailoctopus-success-message')).toBeVisible();
  expect(posted).toEqual(['field_0=reader%40example.com']);
  expect(requested.filter((u) => /\/form\/[^/]+\.js$/.test(u))).toHaveLength(1);
});

test('under a privacy signal, pressing the button still loads the form the visitor asked for', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true });
  });
  const { requested } = await watchFormHosts(page);
  await page.goto(new URL('/newsletter', ORIGIN).toString());
  await reachSection(page);
  await page.waitForTimeout(2000);
  expect(requested).toEqual([]);
  const formScript = page.waitForRequest(/^https:\/\/eocampaign1\.com\/form\/[^/]+\.js$/);
  await button(page).click();
  await formScript;
  await expect(page.locator('#newsletter-section form.emailoctopus-form')).toBeVisible();
});

const FORM_SCRIPT = /^https:\/\/eocampaign1\.com\/form\/[^/]+\.js$/;

test('moving the keyboard focus through the form loads nothing; typing in its field loads the form with the address', async ({ page }) => {
  const { requested } = await watchFormHosts(page);
  await page.goto(new URL('/newsletter', ORIGIN).toString());
  const section = await reachSection(page);

  // Start the Tab order at the section's heading, then Tab until the email field has the focus.
  await section.getByRole('heading', { level: 2 }).first().click();
  let reached = false;
  for (let i = 0; i < 40 && !reached; i += 1) {
    await page.keyboard.press('Tab');
    reached = await field(page).evaluate((el) => el === document.activeElement);
  }
  expect(reached, 'Tab reaches the email field').toBe(true);
  await page.keyboard.press('Tab');
  await expect(button(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(field(page)).toBeFocused();
  await page.waitForTimeout(3000);
  expect(requested, 'requests to the form hosts while the focus only passed through').toEqual([]);

  const formScript = page.waitForRequest(FORM_SCRIPT);
  await page.keyboard.type('reader@example.com');
  await formScript;
  const theirs = page.locator('#newsletter-section form.emailoctopus-form');
  await expect(theirs.locator('input[name="field_0"]')).toHaveValue('reader@example.com');
  await expect(theirs.locator('input[name="field_0"]')).toBeFocused();
});

test('when the form fails to load, pressing Subscribe again tries again', async ({ page }) => {
  await watchFormHosts(page);
  let failNext = true;
  // Registered last, so it answers first: the first load fails, the next goes on to the stand-in.
  await page.route(FORM_SCRIPT, async (route) => {
    if (failNext) {
      failNext = false;
      await route.abort();
      return;
    }
    await route.fallback();
  });
  await page.goto(new URL('/newsletter', ORIGIN).toString());
  const section = await reachSection(page);
  await button(page).click();
  await expect(section.getByText('The sign-up form did not load.')).toBeVisible();
  const retried = page.waitForRequest(FORM_SCRIPT);
  await button(page).click();
  await retried;
  await expect(page.locator('#newsletter-section form.emailoctopus-form')).toBeVisible();
});

test('an embed whose email field is a plain text field still gets the address typed and the focus', async ({ page }) => {
  await watchFormHosts(page);
  await page.route(FORM_SCRIPT, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: formStandIn('text') }),
  );
  await page.goto(new URL('/newsletter', ORIGIN).toString());
  await reachSection(page);
  const formScript = page.waitForRequest(FORM_SCRIPT);
  await field(page).fill('reader@example.com');
  await formScript;
  const theirs = page.locator('#newsletter-section form.emailoctopus-form input[name="field_0"]');
  await expect(theirs).toHaveValue('reader@example.com');
  await expect(theirs).toBeFocused();
});
