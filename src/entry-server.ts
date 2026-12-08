import { renderToHTML } from 'jinge';

import { App } from './main';
import { preparePage } from './prepare-page';
import { ui } from './state';

export async function renderPage() {
  ui.path = location.pathname;
  await preparePage();
  const root = document.getElementById('app')!;
  renderToHTML(App, root);
}
