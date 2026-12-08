import { bootstrap, hydrate } from 'jinge';

import { intlReady } from './i18n';
import { App } from './main';
import { preparePage } from './prepare-page';

const root = document.getElementById('app')!;
if (root.dataset.jgPath === location.pathname && root.hasAttribute('data-jg-order')) {
  await preparePage(root);
  try {
    hydrate(App, root);
  } catch (error) {
    console.warn('Jinge could not hydrate this page. Mounting a fresh view.', error);
    bootstrap(App, root);
  }
} else {
  await intlReady;
  bootstrap(App, root);
}
