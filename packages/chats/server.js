// The server behind `npx wander-chats`. It hands out the built page, only on this computer, and does
// nothing else. dist/ is a folder of plain files, so any other web server will do as well.

import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = fileURLToPath(new URL('dist/', import.meta.url));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2',
};

// The page may only load what comes from here, and nobody else may put it in a frame.
const PAGE_RULES = "default-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
// Code that people try out runs in runner.html, cut off from everything else.
const RUNNER_RULES = 'sandbox allow-scripts';

/** Reads every file of the built page. Nothing outside this list is ever handed out. */
async function readPage(folder) {
  const files = new Map();
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files.set(`/${relative(folder, path).split(sep).join('/')}`, await readFile(path));
  }
  files.set('/', files.get('/index.html'));
  return files;
}

/**
 * Starts the server.
 * @param {{ port?: number, folder?: string }} [options]
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
export async function start({ port = 4200, folder = HOME } = {}) {
  const files = await readPage(folder);
  const server = createServer((request, response) => {
    const [path] = request.url.split('?');
    const file = ['GET', 'HEAD'].includes(request.method) && files.get(path);
    const type = TYPES[extname(path) || '.html'] ?? 'application/octet-stream';
    response.writeHead(file ? 200 : 404, {
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'cache-control': 'no-cache',
      'content-type': file ? type : 'text/plain; charset=utf-8',
      ...(file && type.startsWith('text/html') ? { 'content-security-policy': path === '/runner.html' ? RUNNER_RULES : PAGE_RULES } : {}),
    });
    response.end(request.method === 'HEAD' ? undefined : file || 'There is nothing here.');
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return {
    url: `http://localhost:${server.address().port}`,
    close: () => new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    }),
  };
}
