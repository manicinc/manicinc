/**
 * The consent tests against the built static export (`out/`), served the way GitHub Pages serves it. CI's PR checks
 * build the site with made-up analytics ids (every layer runs) and run `npx playwright test -c
 * playwright.consent.config.ts`. The runner's own Chrome is used, so no browser is downloaded. Contexts a test opens
 * itself (browser.newContext) block service workers too (tests/consent/consent.spec.ts).
 */
import { defineConfig } from '@playwright/test';

const PORT = 4321;

export default defineConfig({
  testDir: './tests/consent',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    channel: 'chrome',
    // The site's service worker would answer the page's own requests (the tracker copy among them) itself, past
    // page.route, so the stand-ins the tests set would never be reached.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node tests/consent/serve-export.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
