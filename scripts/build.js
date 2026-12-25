// Builds both packages. `node scripts/build.js --serve` keeps building while you work and shows the app.

import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = new URL('..', import.meta.url);
const path = name => fileURLToPath(new URL(name, root));
const serve = process.argv.includes('--serve');
const { version } = JSON.parse(await readFile(path('packages/snow/package.json'), 'utf8'));
const out = 'packages/chats/dist';

// The script-tag build of the snow.
const script = {
  entryPoints: [path('packages/snow/src/script.js')],
  outfile: path('packages/snow/dist/wander-snow.min.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  globalName: 'WanderSnow',
  target: 'es2020',
  banner: { js: `/*! wander-snow ${version} | MIT */` },
};

// The app. It ends up as plain files that any web server can hand out.
const app = {
  entryPoints: [path('packages/chats/src/app.js'), path('packages/chats/src/style.css')],
  outdir: path(out),
  bundle: true,
  minify: !serve,
  format: 'esm',
  target: ['es2022', 'safari16.4'],
  loader: { '.woff2': 'file' },
  assetNames: 'assets/[name]',
};

async function copyFiles() {
  await cp(path('packages/snow/dist/wander-snow.min.js'), path(`${out}/wander-snow.min.js`));
  await cp(path('packages/chats/assets'), path(`${out}/assets`), { recursive: true });
  // The fonts may be passed on as long as their license comes along.
  const licenses = await Promise.all(['baloo-2', 'plus-jakarta-sans'].map(font => readFile(fileURLToPath(import.meta.resolve(`@fontsource-variable/${font}/LICENSE`)), 'utf8')));
  await writeFile(path(`${out}/assets/fonts-license.txt`), licenses.join('\n\n'));
  for (const name of ['index.html', 'runner.html', 'icon.svg']) await cp(path(`packages/chats/src/${name}`), path(`${out}/${name}`));
}

await rm(path(out), { recursive: true, force: true });
await mkdir(path(out), { recursive: true });

if (serve) {
  const copies = { name: 'copy-files', setup: build => build.onEnd(copyFiles) };
  await esbuild.build(script);
  const context = await esbuild.context({ ...app, sourcemap: true, plugins: [copies] });
  await context.watch();
  const { port } = await context.serve({ servedir: path(out), host: '127.0.0.1', port: 5173 });
  console.log(`Wander Chats is at http://localhost:${port}`);
} else {
  await Promise.all([esbuild.build(script), esbuild.build(app)]);
  await copyFiles();
  console.log(`Built wander-snow ${version} and the app in ${out}`);
}
