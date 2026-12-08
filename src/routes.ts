import { lazy, renderFunctionComponent, type FC } from 'jinge';

import { PagePending } from './components/pending';

// Route chunks, kept here so navigation can preload them before the click lands.
export const loadDocument = () => import('./pages/document');
export const loadExamples = () => import('./pages/examples');
export const loadEcosystem = () => import('./pages/ecosystem');

const loading = { 'slot:loading': PagePending };

// A prepared first route renders synchronously on both sides of hydration. Later routes
// still use the regular Lazy lifecycle until their chunk has been loaded.
function route(loader: () => Promise<FC>) {
  let resolved: FC | undefined;
  const load = async () => (resolved = await loader());
  const fallback = lazy(load, loading);
  const component: FC = (props, host) => renderFunctionComponent(host, resolved ?? fallback, props);
  return Object.assign(component, { preload: load });
}

export const GuideRoute = route(() => loadDocument().then((mod) => mod.GuideRoute));
export const ApiRoute = route(() => loadDocument().then((mod) => mod.ApiRoute));
export const RouterRoute = route(() => loadDocument().then((mod) => mod.RouterRoute));
export const NotFound = route(() => loadDocument().then((mod) => mod.NotFound));
export const Examples = route(() => loadExamples().then((mod) => mod.Examples));
export const ExampleRoute = route(() => loadExamples().then((mod) => mod.ExampleRoute));
export const Ecosystem = route(() => loadEcosystem().then((mod) => mod.Ecosystem));

/** Warms the chunk a navigation target needs, so the switch has nothing left to fetch. */
export const prefetchRoute = (section: string) => {
  if (section === '/examples') void loadExamples();
  else if (section === '/ecosystem') void loadEcosystem();
  else void loadDocument();
};
