import { stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('site', 'dist');
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

export function startPreview(port: number) {
  return Bun.serve({
    port,
    async fetch(request) {
      try {
        const { pathname } = new URL(request.url);
        let file = path.resolve(root, '.' + decodeURIComponent(pathname));
        if (file !== root && !file.startsWith(root + path.sep)) throw new Error('Invalid path');
        if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
        const body = Bun.file(file);
        if (!(await body.exists())) throw new Error('Missing file');
        return new Response(request.method === 'HEAD' ? null : body, {
          headers: { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' },
        });
      } catch {
        return new Response(Bun.file(path.join(root, '404.html')), {
          status: 404,
          headers: { 'Content-Type': types['.html'] },
        });
      }
    },
  });
}

if (import.meta.main) {
  const server = startPreview(Number(process.env.PORT ?? 5190));
  console.log(`Static Pages preview: http://127.0.0.1:${server.port}`);
}
