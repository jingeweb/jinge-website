import { JSDOM } from 'jsdom';
import { readFile } from 'node:fs/promises';

import type { Demo, Page } from '../src/data.ts';
import type { Locale } from '../src/locale.ts';

export async function pageRoutes(locale: Locale) {
  const { pages, demos }: { pages: Page[]; demos: Demo[] } = JSON.parse(
    await readFile(`src/generated/locales/${locale}.json`, 'utf8'),
  );
  const prefix = '/' + locale;
  return [
    prefix + '/',
    prefix + '/ecosystem/',
    prefix + '/examples/',
    ...pages.map((page) => page.path),
    ...demos.map((demo) => prefix + '/examples/' + demo.id + '/'),
  ];
}

// Call inside a worker. The application reads the URL and initializes its dictionary on import.
export function createPageRenderer(template: string, initialRoute: string) {
  const origin = 'https://jinge.embjs.com';
  const dom = new JSDOM(template, { url: origin + initialRoute });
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
  ] as const) {
    Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
  }
  return {
    async render(route: string, renderPage: () => Promise<void>) {
      dom.reconfigure({ url: origin + route });
      const root = document.getElementById('app')!;
      root.replaceChildren();
      root.removeAttribute('data-jg-order');
      root.dataset.jgPath = route;
      await renderPage();
      return dom.serialize();
    },
    close: () => dom.window.close(),
  };
}
