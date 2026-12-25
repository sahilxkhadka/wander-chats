// Sets one version number everywhere: node scripts/release.js 0.2.0

import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  console.error('Which version? For example: npm run release 0.2.0');
  process.exit(1);
}

for (const name of ['snow', 'chats']) {
  const file = new URL(`../packages/${name}/package.json`, import.meta.url);
  const text = await readFile(file, 'utf8');
  await writeFile(file, text.replace(/"version": "[^"]+"/, `"version": "${version}"`));
}
execFileSync('npm', ['install', '--package-lock-only', '--no-audit', '--no-fund'], { cwd: new URL('..', import.meta.url), stdio: 'inherit' });
console.log(`Both packages are at ${version} now. Is it in CHANGELOG.md?`);
