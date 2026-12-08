// Run after pnpm build. Use the installed Google Chrome or CHROME_PATH.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright-core';

const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  env: { ...process.env, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  const [ready] = await once(server.stdout, 'data');
  const origin = ready.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );
  const errors = [];
  const page = await browser.newPage({ locale: 'en', colorScheme: 'dark' });
  page.on('pageerror', (error) => errors.push(error.message));
  // Hold the bundle until we have retained a reference to the server-rendered node.
  async function open(path, selector) {
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const pattern = '**/assets/*.js';
    await page.route(pattern, async (route) => {
      await gate;
      await route.continue();
    });
    try {
      const response = await page.goto(origin + path, { waitUntil: 'commit' });
      assert.equal(response.status(), 200, path);
      await page.locator(selector).first().waitFor({ state: 'attached' });
      await page.evaluate((sel) => {
        window.ssrNode = document.querySelector(sel);
      }, selector);
    } finally {
      release();
    }
    await page.waitForSelector('#app:not([data-jg-order])');
    assert(
      await page.evaluate((sel) => document.querySelector(sel) === window.ssrNode, selector),
      path,
    );
    await page.unroute(pattern);
  }

  await open('/en/', '.counter-button');
  await page.locator('.counter-button').click();
  await page.waitForFunction(
    () => document.querySelector('.counter-button strong').textContent === '1',
  );
  await open('/en/guide/introduction/', '.prose h2');
  await page.locator('.theme-toggle').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  const originalHeader = await page.locator('header.site-header').elementHandle();
  await page.locator('.desktop-nav a[href="/en/ecosystem/"]').click();
  await page.waitForURL('**/en/ecosystem/');
  await page.locator('main h1').waitFor();
  await page.goBack();
  await page.waitForSelector('.prose h2');
  await page.goForward();
  await page.waitForURL('**/en/ecosystem/');
  await page.goBack();
  await page.waitForSelector('.prose h2');
  assert(
    await originalHeader.evaluate((node) => node.isConnected),
    'SPA navigation replaced the header',
  );
  await page.locator('.language-trigger').click();
  await page.locator('[role=option][lang=zh-TW]').click();
  await page.waitForURL('**/zh-TW/guide/introduction/');
  await page.waitForSelector('.prose h2');
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-TW');
  await open('/zh-CN/examples/slots/', '.example-source pre');
  await open('/zh-TW/api/runtime/', '.prose h2');
  const noJS = await browser.newPage({ javaScriptEnabled: false });
  for (const [url, selector] of [
    ['/', 'main h1'],
    ['/en/guide/introduction/', '.prose h2'],
  ]) {
    assert.equal((await noJS.goto(origin + url)).status(), 200);
    assert((await noJS.locator(selector).first().innerText()).trim());
  }
  assert.deepEqual(errors, []);
  console.log(
    'SSR deep links, DOM identity, interaction, SPA history and locale switching passed.',
  );
} finally {
  await browser?.close();
  server.kill();
}
