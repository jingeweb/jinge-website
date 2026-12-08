import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import type { Page } from '../src/data.ts';

import { locales } from '../src/locale.ts';

const site = path.join('site', 'dist');
const read = (file: string) => readFile(path.join(site, file), 'utf8');

const entries: string[] = JSON.parse(await readFile('src/generated/entries.json', 'utf8'));
assert.equal(entries[0], 'index.html', 'index.html must be the single page entry');

// The default-language home page is also available at the unprefixed root.
const index = await read('index.html');
assert(index.includes('data-jg-order='), 'index.html: missing app mount point');
assert(/<script[^>]+src="\/assets\//.test(index), 'index.html: entry was not bundled');
assert(!index.includes('/src/entry-client.ts'), 'index.html: source entry was not bundled');
assert(/<link rel="stylesheet"[^>]+href="\/assets\//.test(index), 'index.html: missing stylesheet');

const fallback = new JSDOM(await read('404.html'));
assert.equal(
  fallback.window.document.querySelector('meta[http-equiv="refresh"]')?.getAttribute('content'),
  '0;url=/',
  '404.html must redirect to the homepage',
);
fallback.window.close();

// Example previews stay real files because they are loaded in an iframe.
for (const locale of locales) {
  const preview = path.join(site, locale, 'preview', 'hello-world', 'index.html');
  assert((await stat(preview)).isFile(), `missing preview for ${locale}`);
}
const pages: (Page & { html: string })[] = JSON.parse(
  await readFile('src/generated/pages.all.json', 'utf8'),
);
// Every document must exist in every locale; the count itself is free to grow.
for (const locale of locales)
  assert(
    new Set(pages.filter((page) => page.locale === locale).map((page) => page.id)).size ===
      pages.length / locales.length,
    `${locale}: document set differs from the other locales`,
  );
for (const page of pages) {
  const html = await read(path.join(page.path, 'index.html'));
  const doc = new JSDOM(html);
  const root = doc.window.document.querySelector('#app[data-jg-order]');
  assert(root, `Missing SSR root: ${page.path}`);
  assert.equal(root.getAttribute('data-jg-path'), page.path);
  assert.equal(root.querySelector('h1')?.textContent, page.title);
  assert(
    root.querySelector('.prose')?.textContent.trim(),
    `${page.path}: missing prerendered body`,
  );
  assert.equal(doc.window.document.documentElement.lang, page.locale);
  doc.window.close();
  assert(page.html.length > 0, `${page.id}: empty document html`);
  assert(page.path.startsWith('/'), `${page.id}: path must be absolute`);
}

assert.equal((await read('CNAME')).trim(), 'jinge.embjs.com');
console.log(
  `Verified prerendered content, 404 fallback, ${locales.length} locales and ${pages.length} documents.`,
);
