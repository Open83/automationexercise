import { test as base, expect } from '@playwright/test';

// automationexercise.com serves Google ads, including full-screen "vignette"
// interstitials (#google_vignette) that appear after navigation and cover the page.
// They intercept clicks and swallow navigations, which makes UI tests fail at random.
// The ads are irrelevant to what this suite verifies, so block the ad networks for
// every UI test. This does not touch the application's own requests.
const AD_HOSTS = [
  'googlesyndication.com',
  'doubleclick.net',
  'googleadservices.com',
  'adservice.google.com',
  'googletagservices.com',
  'googletagmanager.com',
  'google-analytics.com',
  'amazon-adsystem.com',
  'adnxs.com',
  'taboola.com',
  'outbrain.com',
];

const isAdRequest = (url) =>
  AD_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));

const isAppHost = (url) => /(^|\.)automationexercise\.com$/.test(new URL(url).hostname);

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(isAdRequest, (route) => route.abort());
    await use(context);
  },

  // The demo site sometimes sheds load with HTTP 5xx ("under heavy load (queue full)").
  // That is not a test bug, but without this it only shows up as an unrelated timeout.
  // Record every 5xx from the site and attach it to FAILED tests so the cause is visible.
  // This never hides or retries anything: the test still fails.
  page: async ({ page }, use, testInfo) => {
    const serverErrors = [];
    page.on('response', (response) => {
      if (response.status() >= 500 && isAppHost(response.url())) {
        serverErrors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
      }
    });

    await use(page);

    if (serverErrors.length > 0 && testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach('site-5xx-responses', {
        body: serverErrors.join('\n'),
        contentType: 'text/plain',
      });
      console.log(`[site 5xx during failed test] ${testInfo.title}\n  ${serverErrors.join('\n  ')}`);
    }
  },
});

export { expect };
