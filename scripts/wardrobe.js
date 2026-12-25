// Draws docs/pictures/wardrobe.png: everyone in the wardrobe, with their names. Run it after adding an outfit.

import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from './examples.js';

const picture = fileURLToPath(new URL('../docs/pictures/wardrobe.png', import.meta.url));

const html = `<!doctype html>
<style>
  body { margin: 0; background: #18204d; color: #f1f3ff; font: 17px/1.35 system-ui, sans-serif }
  main { display: grid; grid-template-columns: repeat(6, 200px); gap: 34px 0; padding: 12px 20px 30px; width: max-content }
  figure { margin: 0; text-align: center }
  canvas { display: block; width: 200px; height: 188px }
  figcaption span { display: block; color: #aeb9e4; font-size: 14.5px }
</style>
<main></main>
<script type="module">
  import { drawSnowman, outfits } from '/packages/snow/src/index.js';
  for (const [i, outfit] of outfits().entries()) {
    const figure = document.createElement('figure');
    const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 376 });
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    drawSnowman(ctx, { x: 100, y: 180, size: 152, outfit, scale: 2, lookX: i % 2 ? -0.6 : 0.6, wave: i % 3 === 1 ? 0.9 : 0 });
    const caption = document.createElement('figcaption');
    const from = document.createElement('span');
    from.textContent = outfit.from;
    caption.append(outfit.name, from);
    figure.append(canvas, caption);
    document.querySelector('main').append(figure);
  }
  document.documentElement.dataset.ready = '';
</script>`;

const [browser, server] = await Promise.all([chromium.launch(), serve()]);
const page = await browser.newPage({ viewport: { width: 1240, height: 400 }, deviceScaleFactor: 1.5 });
await page.route('**/wardrobe', route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
await page.goto(`${server.url}/wardrobe`);
await page.waitForSelector('html[data-ready]');
await page.locator('main').screenshot({ path: picture });
await browser.close();
await server.close();
console.log('Drew docs/pictures/wardrobe.png');
