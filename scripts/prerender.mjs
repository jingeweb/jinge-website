import { JSDOM } from 'jsdom';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isMainThread, Worker, workerData } from 'node:worker_threads';

import { defaultLocale, locales } from '../src/locale.ts';

const output = path.resolve('site/dist');
if (isMainThread) {
  const pages = JSON.parse(await readFile('src/generated/pages.all.json', 'utf8'));
  const demos = JSON.parse(await readFile('src/generated/demos.json', 'utf8'));
  // The current website owns a module-level locale and dictionary. Isolate each language
  // in its own worker, render its routes sequentially and dispose each component tree.
  await Promise.all(
    locales.map((locale) => {
      const prefix = '/' + locale;
      const routes = [
        prefix + '/',
        prefix + '/ecosystem/',
        prefix + '/examples/',
        ...pages.filter((p) => p.locale === locale).map((p) => p.path),
        ...demos.map((d) => prefix + '/examples/' + d.id + '/'),
      ];
      return new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { locale, routes } });
        worker.once('error', reject);
        worker.once('exit', (code) =>
          code ? reject(new Error('SSR worker exited ' + code)) : resolve(),
        );
      });
    }),
  );
  await copyFile(path.join(output, defaultLocale, 'index.html'), path.join(output, 'index.html'));
} else {
  const { routes, locale } = workerData;
  const template = await readFile(path.join(output, 'index.html'), 'utf8');
  const origin = 'https://jinge.embjs.com';
  const dom = new JSDOM(template, { url: origin + routes[0] });
  // Browser-dependent modules are imported only after the build worker owns its DOM realm.
  for (const key of [
    'window',
    'document',
    'location',
    'history',
    'Node',
    'Element',
    'HTMLElement',
    'Text',
    'Comment',
    'DocumentFragment',
  ]) {
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
  }
  const { renderPage } = await import('../site/server/entry-server.js');
  for (const route of routes) {
    dom.reconfigure({ url: origin + route });
    const root = document.getElementById('app');
    root.replaceChildren();
    root.removeAttribute('data-jg-order');
    root.dataset.jgPath = route;
    await renderPage();
    const dir = path.join(output, route);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), dom.serialize());
  }
  dom.window.close();
  console.log(`Prerendered ${routes.length} ${locale} routes`);
}
