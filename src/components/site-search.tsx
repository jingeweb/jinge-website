import { onMount, ref, t, vm } from 'jinge';

import { loadDataset } from '../data';
import { currentLocale, href } from '../i18n';
import { searchSite } from '../search';
import { Icon } from './icon';

export function SiteSearch() {
  const dialog = ref<HTMLDialogElement>();
  const input = ref<HTMLInputElement>();
  const state = vm({
    query: '',
    status: 'ready' as 'ready' | 'loading' | 'failed',
    results: [] as ReturnType<typeof searchSite>,
  });
  let data: Awaited<ReturnType<typeof loadDataset>> | undefined;

  function search(query: string) {
    state.query = query;
    state.results = data ? searchSite(data.pages, data.demos, query, href('/examples/')) : [];
  }
  async function open() {
    const modal = dialog.value;
    if (!modal || !input.value || modal.open) return;
    data = undefined;
    state.status = 'loading';
    input.value.value = '';
    search('');
    modal.showModal();
    input.value.focus();
    const locale = currentLocale();
    try {
      const dataset = await loadDataset(locale);
      if (!modal.open || locale !== currentLocale()) return;
      data = dataset;
      state.status = 'ready';
      search(input.value.value);
    } catch {
      if (modal.open && locale === currentLocale()) state.status = 'failed';
    }
  }
  function onKey(event: KeyboardEvent) {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.value?.close();
      return;
    }
    const links = Array.from(dialog.value?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []);
    if (event.key === 'Enter' && event.target === input.value && links.length) {
      event.preventDefault();
      links[0].click();
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && links.length) {
      event.preventDefault();
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? links.length : index) - 1;
      links[(next + links.length) % links.length].focus();
    }
  }
  onMount(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k')
        return;
      event.preventDefault();
      void open();
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  });
  return (
    <>
      <button
        type="button"
        className="search-trigger inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2 text-muted hover:text-ink max-[760px]:border-0 max-[760px]:bg-transparent max-[760px]:p-1 min-[950px]:w-[165px]"
        aria-haspopup="dialog"
        aria-label={t('站内搜索')}
        on:click={() => void open()}
      >
        <Icon name="search" className="text-[18px]" />
        <span className="text-[12px] max-[950px]:hidden">{t('搜索')}</span>
      </button>
      <dialog
        ref={dialog}
        aria-label={t('站内搜索')}
        className="site-search fixed inset-x-0 top-[12vh] mx-auto my-0 w-[min(36rem,calc(100%_-_2rem))] rounded-xl border border-line bg-surface p-0 text-ink shadow-site backdrop:bg-black/40"
        on:keyDown={onKey}
        on:click={(event) => {
          if (event.target === dialog.value) {
            const rect = dialog.value!.getBoundingClientRect();
            if (
              event.clientX < rect.left ||
              event.clientX > rect.right ||
              event.clientY < rect.top ||
              event.clientY > rect.bottom
            )
              dialog.value!.close();
          }
        }}
      >
        <div className="flex items-center gap-2 px-4 py-3">
          <Icon name="search" className="text-xl text-muted" />
          <input
            ref={input}
            type="search"
            aria-label={t('站内搜索')}
            placeholder={t('搜索文档和示例…')}
            className="min-w-0 flex-1 bg-transparent py-1 text-base text-ink outline-none"
            on:input={(event) => search(event.target.value)}
          />
          <button
            type="button"
            aria-label={t('关闭搜索')}
            className="grid place-items-center rounded bg-subtle p-1 text-muted hover:text-ink"
            on:click={() => dialog.value?.close()}
          >
            <Icon name="close" className="text-lg" />
          </button>
        </div>
        {state.results.length > 0 && (
          <ul className="m-0 max-h-[55dvh] list-none overflow-y-auto border-t border-line p-2">
            {state.results.map((result) => (
              <li key={result.url}>
                <a
                  className="block rounded-md px-3 py-2 hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-offset-[-2px]"
                  href={result.url}
                  on:click={() => dialog.value?.close()}
                >
                  <strong className="block text-sm">{result.title}</strong>
                  <span className="line-clamp-2 text-xs text-muted">{result.detail}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <div
          role="status"
          className="text-sm text-muted [&_p]:m-0 [&_p]:border-t [&_p]:border-line [&_p]:px-4 [&_p]:py-3"
        >
          {state.status === 'failed' ? (
            <p>{t('搜索数据加载失败，请重新打开搜索。')}</p>
          ) : state.query.trim() && state.results.length === 0 ? (
            <p>{state.status === 'loading' ? t('正在加载…') : t('未找到匹配结果')}</p>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
