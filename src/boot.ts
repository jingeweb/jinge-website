import { locales, selectStartupLocale, type Locale } from './locale';

// Imported first so the URL is final before `./i18n` (which reads it at module scope) is evaluated.

// The first path segment always names a locale. Unknown segments are dropped rather than 404'd.
const segment = location.pathname.split('/')[1] ?? '';
if (!(locales as readonly string[]).includes(segment)) {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem('jinge-locale');
  } catch {
    /* Storage is optional; the URL keeps working without it. */
  }
  const preferred: Locale = selectStartupLocale(stored, navigator.language);
  const rest = location.pathname.slice(segment.length + 1) || '/';
  const target = `/${preferred}${rest.startsWith('/') ? rest : `/${rest}`}${location.search}${location.hash}`;
  const root = document.getElementById('app');
  if (
    location.pathname === '/' &&
    root?.dataset.jgPath &&
    preferred !== document.documentElement.lang
  ) {
    location.replace(target);
  } else history.replaceState(history.state, '', target);
}

// Directory URLs keep their trailing slash; real files must not gain one.
if (!location.pathname.endsWith('/') && !/\.[^/]+$/.test(location.pathname))
  history.replaceState(
    history.state,
    '',
    `${location.pathname}/${location.search}${location.hash}`,
  );

document.documentElement.lang = location.pathname.split('/')[1] || 'zh-CN';
