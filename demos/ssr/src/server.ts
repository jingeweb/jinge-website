import { renderToHTML } from 'jinge';
import { JSDOM } from 'jsdom';
import { randomInt } from 'node:crypto';

import { Counter } from './Counter';

export function renderCounter() {
  const dom = new JSDOM('<div id="counter"></div>');
  try {
    const root = dom.window.document.getElementById('counter')!;
    const initialCount = randomInt(10000);
    root.dataset.initialCount = String(initialCount);
    return renderToHTML(Counter, root, { initialCount });
  } finally {
    dom.window.close();
  }
}
