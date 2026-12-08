// Run against the build by default, or pass the URL of a running dev server.
import assert from 'node:assert/strict';
import { chromium, type Browser, type ElementHandle } from 'playwright-core';

import { startPreview } from './serve.ts';

const devOrigin = process.argv[2];
const server = devOrigin ? undefined : startPreview(0);
const origin = devOrigin ?? `http://127.0.0.1:${server!.port}`;
let browser: Browser | undefined;
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );
  const errors: string[] = [];
  const page = await browser.newPage({ locale: 'en', colorScheme: 'dark' });
  page.on('pageerror', (error) => errors.push(error.message));
  // Hold the bundle until we have retained a reference to the server-rendered node.
  async function open(
    path: string,
    selector: string,
    root = '#app',
    devEntry = '/src/entry-client.ts',
  ) {
    const { promise: gate, resolve: release } = Promise.withResolvers<void>();
    let original: ElementHandle;
    const pattern = devOrigin ? '**' + devEntry + '*' : '**/assets/*.js';
    await page.route(pattern, async (route) => {
      await gate;
      await route.continue();
    });
    try {
      const response = await page.goto(origin + path, { waitUntil: 'commit' });
      assert.equal(response?.status(), 200, path);
      original = await page.locator(selector).first().elementHandle();
    } finally {
      release();
    }
    await page.waitForSelector(root + ':not([data-jg-order])');
    assert(
      await original.evaluate((node, sel) => node === document.querySelector(sel), selector),
      path,
    );
    await page.unroute(pattern);
  }

  await open('/en/', '.counter-button');
  await page.locator('.counter-button').click();
  await page.waitForFunction(
    () => document.querySelector('.counter-button strong')?.textContent === '1',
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
  const search = page.getByRole('dialog');
  const query = search.getByRole('searchbox');
  await page.getByRole('button', { name: '站內搜尋' }).click();
  await query.fill('演進歷史');
  assert.match(
    (await search.getByRole('link').first().getAttribute('href')) ?? '',
    /zh-TW\/guide\/philosophy\/#/,
  );
  await query.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/zh-TW/guide/philosophy/#*');
  await page.waitForFunction(() => {
    const heading = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const top = heading?.getBoundingClientRect().top;
    return top !== undefined && top >= 0 && top < innerHeight;
  });
  await page.keyboard.press('Control+k');
  await query.fill('xyz-no-such-result');
  await search.getByText('找不到相符的結果').waitFor();
  await query.press('Escape');
  await search.waitFor({ state: 'hidden' });
  await open('/en/', '.counter-button');
  await page.keyboard.press('Meta+k');
  await query.fill('onMount');
  await search.getByRole('link').first().waitFor();
  assert.match(
    (await search.getByRole('link').first().getAttribute('href')) ?? '',
    /en\/api\/runtime\/#/,
  );
  await query.press('Enter');
  await page.waitForURL('**/en/api/runtime/#*');

  await open('/en/examples/ssr/', '.example-source pre');
  for (const entry of ['src/server.ts', 'src/client.ts']) {
    const section = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: entry, exact: true }) })
      .last();
    assert.match(
      await section.locator('pre').innerText(),
      entry.endsWith('server.ts') ? /renderToHTML/ : /hydrate/,
    );
  }
  await open(
    '/en/preview/ssr/',
    'button',
    '#counter',
    '/src/generated/demo-sources/en/ssr/src/client.ts',
  );
  const initial = Number(await page.locator('#counter').getAttribute('data-initial-count'));
  assert.equal(await page.locator('output').innerText(), String(initial));
  await page.getByRole('button', { name: '+1', exact: true }).click();
  await page.waitForFunction(
    (next) => document.querySelector('output')?.textContent === String(next),
    initial + 1,
  );

  const noJS = await browser.newPage({ javaScriptEnabled: false });
  for (const [url, selector] of [
    ['/', 'main h1'],
    ['/en/guide/introduction/', '.prose h2'],
    ['/en/guide/ssr/', '.prose h2'],
    ['/en/preview/ssr/', '#counter[data-jg-order] output'],
  ]) {
    assert.equal((await noJS.goto(origin + url))?.status(), 200);
    assert((await noJS.locator(selector).first().innerText()).trim());
  }
  assert.deepEqual(errors, []);
  console.log(
    'SSR deep links, DOM identity, interaction, SPA history and locale switching passed.',
  );
} finally {
  await browser?.close();
  await server?.stop(true);
}
