// Shows the pages in examples/. The page tests use this server too.

import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));

/** Serves the whole repository, with the React example built on the fly. */
export async function serve(port = 0) {
  const context = await esbuild.context({
    absWorkingDir: root,
    entryPoints: ['examples/react.jsx'],
    outdir: 'examples',
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    write: false,
  });
  const server = await context.serve({ servedir: root, host: '127.0.0.1', port });
  return { url: `http://127.0.0.1:${server.port}`, close: () => context.dispose() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await import('./build.js');
  const { url } = await serve(5174);
  console.log(`The examples are at ${url}/examples/`);
}
