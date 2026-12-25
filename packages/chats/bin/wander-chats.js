#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const HELP = `Wander Chats: a chat page with real snow on the message box.

  npx wander-chats [options]

  --port <number>   where to listen (4200)
  --no-open         do not open the browser
  --version         print the version
  --help            print this

Everything runs in your browser. There is no account and no AI, and nothing is sent anywhere.`;

const fail = message => {
  console.error(message);
  process.exit(1);
};

let options;
try {
  options = parseArgs({
    options: { port: { type: 'string' }, open: { type: 'boolean', default: true }, version: { type: 'boolean' }, help: { type: 'boolean' } },
    allowNegative: true,
  }).values;
} catch (error) {
  fail(`${error.message}\n\n${HELP}`);
}

if (options.help) {
  console.log(HELP);
} else if (options.version) {
  console.log(JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version);
} else {
  const port = options.port === undefined ? 4200 : Number(options.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535) fail('--port needs a number between 0 and 65535.');
  const { start } = await import('../server.js');
  const server = await start({ port }).catch(error => fail(
    error.code === 'EADDRINUSE' ? `Port ${port} is taken. Try: npx wander-chats --port ${port + 1}`
      : error.code === 'ENOENT' ? 'The page is not built yet. Run "npm run build" first.'
        : error.message,
  ));
  console.log(`\n  Wander Chats is at ${server.url}\n`);
  if (options.open && process.stdout.isTTY) {
    const [command, ...rest] = { darwin: ['open'], win32: ['cmd', '/c', 'start', ''] }[process.platform] ?? ['xdg-open'];
    spawn(command, [...rest, server.url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  }
}
