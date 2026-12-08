import { MessageChannel, parentPort, workerData } from 'node:worker_threads';
import { ModuleRunner } from 'vite/module-runner';

import type { renderPage } from '../src/entry-server.ts';

import { createPageRenderer } from './render-page.ts';

const { template, route }: { template: string; route: string } = workerData;
const renderer = createPageRenderer(template, route);
// Vite caches and transforms the modules. Each request evaluates them in a fresh DOM realm.
const runner = new ModuleRunner({
  hmr: false,
  transport: {
    invoke(payload) {
      const { port1, port2 } = new MessageChannel();
      return new Promise((resolve) => {
        port1.once('message', resolve);
        parentPort!.postMessage({ payload, reply: port2 }, [port2]);
      });
    },
  },
});
try {
  const entry = await runner.import<{ renderPage: typeof renderPage }>('/src/entry-server.ts');
  parentPort!.postMessage({ html: await renderer.render(route, entry.renderPage) });
} finally {
  await runner.close();
  renderer.close();
}
