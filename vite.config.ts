import tailwindcss from '@tailwindcss/vite';
import { jingeVitePlugin } from 'jinge-compiler';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

import { devSsg } from './scripts/dev-ssg.ts';

// Vite bundles the shared page shell and iframe entries before Bun prerenders the site.
const root = resolve('site');
const entries = JSON.parse(readFileSync('src/generated/entries.json', 'utf8')) as string[];
export default defineConfig(({ isSsrBuild }) => ({
  root,
  base: '/',
  publicDir: resolve('public'),
  resolve: {
    alias: [{ find: /^\/src\//, replacement: resolve('src') + '/' }],
  },
  ssr: { noExternal: ['jinge', 'jinge-router'] },
  // The dependency pre-scan transforms every reachable `.tsx` with its own JSX settings, which
  // default to React's automatic runtime — the scan would then report a missing
  // `react/jsx-dev-runtime`. Jinge compiles JSX itself, so tell the scanner to use a classic
  // pragma instead; it only needs the import graph, not real output.
  optimizeDeps: {
    rolldownOptions: {
      transform: {
        jsx: { runtime: 'classic', pragma: 'jingeJsx', pragmaFrag: 'jingeJsxFragment' },
      },
    },
  },
  server: {
    port: 8081,
    watch: {
      ignored: [root + '/**', resolve('src/generated') + '/**'],
    },
  },
  plugins: [
    devSsg(),
    ...(!isSsrBuild ? [tailwindcss()] : []),
    jingeVitePlugin({
      importAlias: 'source',
      intl: { dropDefaultText: false },
    }),
  ],
  build: {
    target: 'esnext',
    outDir: isSsrBuild ? 'server' : 'dist',
    rollupOptions: {
      input: isSsrBuild
        ? resolve('src/entry-server.ts')
        : entries.map((entry) => resolve(root, entry)),
    },
  },
}));
