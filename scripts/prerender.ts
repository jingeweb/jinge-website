import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isMainThread, Worker, workerData } from 'node:worker_threads';

import { defaultLocale, type Locale, locales } from '../src/locale.ts';
import { createPageRenderer, pageRoutes } from './render-page.ts';

const output = path.resolve('site/dist');
if (isMainThread) {
  // The current website owns a module-level locale and dictionary. Isolate each language
  // in its own worker, render its routes sequentially and dispose each component tree.
  await Promise.all(
    locales.map(async (locale) => {
      const routes = await pageRoutes(locale);
      return new Promise<void>((resolve, reject) => {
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
  const { routes, locale }: { routes: string[]; locale: Locale } = workerData;
  const template = await readFile(path.join(output, 'index.html'), 'utf8');
  const renderer = createPageRenderer(template, routes[0]);
  const { renderPage } = await import('#prerender-entry');
  for (const route of routes) {
    const dir = path.join(output, route);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), await renderer.render(route, renderPage));
  }
  renderer.close();
  console.log(`Prerendered ${routes.length} ${locale} routes`);
}
