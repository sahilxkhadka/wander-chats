import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { start } from '../server.js';

let app, folder;
before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'wander-'));
  await mkdir(join(folder, 'dist', 'assets'), { recursive: true });
  await writeFile(join(folder, 'secret.txt'), 'not for you');
  await writeFile(join(folder, 'dist', 'index.html'), '<title>Hi</title>');
  await writeFile(join(folder, 'dist', 'runner.html'), '<title>Runner</title>');
  await writeFile(join(folder, 'dist', 'assets', 'letters.woff2'), 'abc');
  app = await start({ port: 0, folder: join(folder, 'dist') });
});
after(async () => {
  await app.close();
  await rm(folder, { recursive: true });
});

test('it hands out the page and its files, with the right types', async () => {
  const page = await fetch(app.url);
  assert.equal(await page.text(), '<title>Hi</title>');
  assert.match(page.headers.get('content-type'), /^text\/html/);
  assert.equal((await fetch(`${app.url}/index.html?from=somewhere`)).status, 200);
  assert.equal((await fetch(`${app.url}/assets/letters.woff2`)).headers.get('content-type'), 'font/woff2');
  assert.equal(await (await fetch(app.url, { method: 'HEAD' })).text(), '');
});

test('it hands out nothing else', async () => {
  for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/secret.txt', '/assets', '/nope']) assert.equal((await fetch(app.url + path)).status, 404, path);
  assert.equal((await fetch(app.url, { method: 'POST', body: 'hello' })).status, 404);
});

test('the page may only load its own files, and code that people try out is locked up', async () => {
  const rules = async path => (await fetch(app.url + path)).headers.get('content-security-policy');
  assert.match(await rules('/'), /default-src 'self'/);
  assert.doesNotMatch(await rules('/'), /https?:|unsafe/);
  assert.equal(await rules('/runner.html'), 'sandbox allow-scripts');
});

test('the website on Vercel follows the same rules', async () => {
  const { headers } = JSON.parse(await readFile(new URL('../../../vercel.json', import.meta.url), 'utf8'));
  const sent = new Map(headers.map(rule => [rule.source, rule.headers]));
  for (const path of ['/', '/index.html', '/runner.html']) {
    const here = (await fetch(app.url + path)).headers;
    for (const { key, value } of [...sent.get('/(.*)'), ...sent.get(path)]) assert.equal(value, here.get(key), `${key} of ${path}`);
  }
});
