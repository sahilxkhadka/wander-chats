// What the page tests share: a server for the whole repository and a browser.
// Build first (`npm run build`), because the app is tested as it ships.

import { after, before } from 'node:test';
import { chromium } from 'playwright';
import { serve } from '../scripts/examples.js';

/** Starts a browser for one test file. Returns a function that opens pages in it. */
export function browser() {
  let running, server;
  before(async () => {
    [running, server] = await Promise.all([chromium.launch(), serve()]);
  });
  after(async () => {
    await running.close();
    await server.close();
  });

  /**
   * Opens a page. Any error on it makes the test fail at the end.
   * @param {import('node:test').TestContext} t
   * @param {string} path
   * @param {import('playwright').BrowserContextOptions & { setup?: (page: import('playwright').Page) => any }} [options]
   */
  return async function open(t, path, { setup, ...options } = {}) {
    const context = await running.newContext({ viewport: { width: 900, height: 760 }, ...options });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => message.type() === 'error' && !/404/.test(message.text()) && errors.push(message.text()));
    // The tests must also pass without the internet.
    await page.route(url => url.hostname !== '127.0.0.1', route => route.fulfill({ status: 204, body: '' }));
    await setup?.(page);
    await page.goto(server.url + path);
    t.after(async () => {
      await context.close();
      if (errors.length) throw new Error(`The page had errors:\n${errors.join('\n')}`);
    });
    return page;
  };
}

/** Drags with the mouse, in small steps, and lets go at the end. */
export async function drag(page, points, { steps = 14, hold = false } = {}) {
  const [first, ...rest] = points;
  await page.mouse.move(...first);
  await page.mouse.down();
  for (const point of rest) await page.mouse.move(...point, { steps });
  if (!hold) await page.mouse.up();
}
