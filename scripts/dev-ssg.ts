import type { HotPayload, Plugin, ViteDevServer } from 'vite';

import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { Worker, type MessagePort } from 'node:worker_threads';

import { defaultLocale, detectLocale } from '../src/locale.ts';
import { withTrailingSlash } from '../src/path.ts';
import { pageRoutes } from './render-page.ts';

const entryModules = [
  'entry-client.ts',
  'entry-server.ts',
  'prepare-page.ts',
  'routes.ts',
  'main.tsx',
  'i18n.ts',
  'locale.ts',
  'data.ts',
  'state.ts',
].map((file) => resolve('src', file));

const run = promisify(execFile);

function render(server: ViteDevServer, template: string, route: string): Promise<string> {
  const worker = new Worker(resolve('scripts/dev-render-worker.ts'), {
    workerData: { template, route },
  });
  return new Promise((resolve, reject) => {
    worker.on(
      'message',
      (message: { html: string } | { payload: HotPayload; reply: MessagePort }) => {
        if ('html' in message) return resolve(message.html);
        const { payload, reply } = message;
        void server.environments.ssr.hot
          .handleInvoke(payload)
          .then(
            (result) => reply.postMessage(result),
            (error: Error) =>
              reply.postMessage({ error: { message: error.message, stack: error.stack } }),
          )
          .finally(() => reply.close());
      },
    );
    worker.once('error', reject);
    worker.once('exit', (code) =>
      reject(new Error('Page renderer exited before returning HTML (' + code + ')')),
    );
  });
}

export function devSsg(): Plugin {
  return {
    name: 'jinge:dev-ssg',
    apply: 'serve',
    configureServer(server) {
      const contentDirs = ['content', 'demos'].map((dir) => resolve(dir) + '/');
      const dictionaries = resolve('intl/translate.csv');
      const demoTranslations = resolve('intl/demos.csv');
      server.watcher.add([resolve('src'), ...contentDirs, dictionaries, demoTranslations]);
      let refresh = Promise.resolve();
      // Content generation rewrites the HTML shell and preview files. Let Vite read them once ready.
      server.middlewares.use(async (_req, _res, next) => {
        try {
          await refresh;
        } catch (error) {
          return next(error);
        }
        next();
      });
      const onChange = (file: string) => {
        if (
          file !== dictionaries &&
          file !== demoTranslations &&
          !contentDirs.some((dir) => file.startsWith(dir))
        )
          return;
        refresh = refresh
          .catch(() => undefined)
          .then(async () => {
            if (file === dictionaries) await run('intl-compile', []);
            else await run('bun', ['run', 'scripts/content.ts']);
            for (const env of Object.values(server.environments)) env.moduleGraph.invalidateAll();
            server.ws.send({ type: 'full-reload' });
          });
        void refresh.catch((error: Error) => server.config.logger.error(error.message));
      };
      for (const event of ['add', 'change', 'unlink'] as const) server.watcher.on(event, onChange);
    },
    handleHotUpdate({ file, server }) {
      if (!entryModules.includes(file)) return;
      server.ws.send({ type: 'full-reload' });
      return [];
    },
    transformIndexHtml: {
      order: 'post',
      async handler(template, { server, filename, originalUrl }) {
        if (!server || filename !== resolve('site/index.html')) return;
        const { pathname } = new URL(originalUrl ?? '/', 'http://localhost');
        const directory = withTrailingSlash(pathname.replace(/\/index\.html$/, '/'));
        const route = directory === '/' ? '/' + defaultLocale + '/' : directory;
        const routes = await pageRoutes(detectLocale(route));
        if (routes.includes(route)) return render(server, template, route);
      },
    },
  };
}
