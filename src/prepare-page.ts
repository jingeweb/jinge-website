import { ensureLoaded, prepareDocument } from './data';
import { currentLocale, intlReady } from './i18n';
import { stripLocale } from './locale';
import {
  ApiRoute,
  Ecosystem,
  ExampleRoute,
  Examples,
  GuideRoute,
  RouterRoute,
  loadExamples,
} from './routes';

export async function preparePage(existing?: HTMLElement) {
  await intlReady;
  const [, section, slug] = stripLocale(location.pathname).split('/');
  const locale = currentLocale();
  switch (section) {
    case 'api':
    case 'guide':
    case 'router':
      await Promise.all([
        ensureLoaded(),
        { api: ApiRoute, guide: GuideRoute, router: RouterRoute }[section].preload(),
        prepareDocument(
          locale,
          section + '/' + slug,
          existing?.querySelector<HTMLElement>('.prose') ?? undefined,
        ),
      ]);
      break;
    case 'examples':
      await Promise.all([
        ensureLoaded(),
        (slug ? ExampleRoute : Examples).preload(),
        slug &&
          loadExamples().then((mod) =>
            mod.prepareExample(`../generated/examples/${locale}/${slug}.json`),
          ),
      ]);
      break;
    case 'ecosystem':
      await Ecosystem.preload();
      break;
  }
}
