// Draws the picture that shows up when someone shares a link: packages/chats/assets/card.jpg for the
// website and docs/pictures/card.png for the repository on GitHub, which likes it a little wider.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from './examples.js';

const path = name => fileURLToPath(new URL(`../${name}`, import.meta.url));
const logo = (await readFile(path('docs/pictures/logo.svg'), 'utf8')).replace(/<rect[^>]*>/, '').replace('0 0 256 256', '40 26 176 210');
const font = name => `/node_modules/@fontsource-variable/${name}-latin-wght-normal.woff2`;

const html = `<!doctype html>
<style>
  @font-face { font-family: Round; font-weight: 400 800; src: url("${font('baloo-2/files/baloo-2')}") }
  @font-face { font-family: Sans; font-weight: 200 800; src: url("${font('plus-jakarta-sans/files/plus-jakarta-sans')}") }
  body { margin: 0; width: 100vw; height: 100vh; overflow: hidden; background: linear-gradient(#0a1030, #2a3a78); color: #f1f3ff }
  canvas { position: absolute; inset: 0; width: 100%; height: 100% }
  header { position: absolute; left: 84px; top: 84px }
  h1 { display: flex; align-items: center; gap: 20px; margin: 0 0 14px; font: 800 104px/1 Round; letter-spacing: -.025em }
  h1 svg { width: 108px; height: 129px; margin-top: -26px }
  h1 b { color: #ff8ba6; font-weight: 800 }
  h1 span { transform: translateY(7px) }
  p { margin: 0; font: 600 37px/1.32 Sans; letter-spacing: -.015em; color: #d5dcf8 }
</style>
<canvas></canvas>
<header>
  <h1>${logo}<span>wander<b>chats</b></span></h1>
  <p>A chat box covered in snow.<br>Roll it, throw it, build a snowman.</p>
</header>
<script type="module">
  import { drawSnowman } from '/packages/snow/src/index.js';
  import { range, view } from '/packages/chats/src/scene.js';

  await Promise.all(['800 104px Round', '600 37px Sans', '500 31px Sans'].map(font => document.fonts.load(font)));
  const canvas = document.querySelector('canvas');
  const [w, h] = [innerWidth, innerHeight];
  canvas.width = w * devicePixelRatio;
  canvas.height = h * devicePixelRatio;
  const ctx = canvas.getContext('2d');
  ctx.scale(devicePixelRatio, devicePixelRatio);

  // The same flakes every time, and none behind the words, where they would look like dirt.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flakes = (count, small, large) => {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < count; i++) {
      const [x, y, r] = [random() * w, random() * h, small + random() ** 3 * (large - small)];
      ctx.globalAlpha = 0.35 + random() * 0.55;
      if (x > 70 && x < 820 && y > 50 && y < 310) continue;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const peaks = range(await view(), { sun: '#8293d3', shade: '#36457f', rock: '#273467', haze: '#2a3975', near: '#1a2455' });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(peaks, w - 1420, h - 430, 1420, 474);
  flakes(130, 0.8, 4);

  // The message box.
  const box = { x: 84, y: h - 176, w: w - 168, h: 104 };
  ctx.shadowColor = '#050a2480';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#1d2859';
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 52);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#a9b8ff66';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '500 31px Sans';
  ctx.fillStyle = '#f1f3ff';
  ctx.textBaseline = 'middle';
  ctx.fillText('build a snowman', box.x + 54, box.y + 58);
  ctx.fillStyle = '#ff8ba6';
  ctx.fillRect(box.x + 58 + ctx.measureText('build a snowman').width, box.y + 40, 3, 36);
  ctx.fillStyle = '#d92f5f';
  ctx.beginPath();
  ctx.arc(box.x + box.w - 54, box.y + 54, 34, 0, 7);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4.5;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(\`M\${box.x + box.w - 54} \${box.y + 68}v-28m-12 12 12-12 12 12\`));

  // Snow on top of it: once in shade, and the same again in white, a little higher.
  const cap = (up, color) => {
    const [from, to] = [box.x + 12, box.x + box.w - 12];
    const edge = x => Math.min(1, (x - from) / 74, (to - x) / 74);
    const round = x => 1 - Math.sqrt(1 - (1 - Math.max(0, edge(x))) ** 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let x = from; x <= to; x += 2) ctx.lineTo(x, box.y + round(x) * 34 - Math.sqrt(Math.max(0, edge(x))) * (23 + 5 * Math.sin(x / 71) + 3 * Math.sin(x / 29 + 1)));
    for (let x = to; x >= from; x -= 2) ctx.lineTo(x, box.y + round(x) * 34 + Math.sqrt(Math.max(0, edge(x))) * (9 + 5 * Math.sin(x / 47) + 3 * Math.sin(x / 19)) - up);
    ctx.fill();
  };
  cap(0, '#dcdee4');
  cap(7, '#f7f7f8');

  drawSnowman(ctx, { x: w - 246, y: box.y - 14, size: 372, outfit: 'topi', scale: devicePixelRatio, lookX: -0.7, wave: 0.9 });
  document.documentElement.dataset.ready = '';
</script>`;

const [browser, server] = await Promise.all([chromium.launch(), serve()]);
for (const { file, ...viewport } of [
  { file: 'packages/chats/assets/card.jpg', width: 1200, height: 630 },
  { file: 'docs/pictures/card.png', width: 1280, height: 640 },
]) {
  const page = await browser.newPage({ viewport });
  await page.route('**/card', route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
  await page.goto(`${server.url}/card`);
  await page.waitForSelector('html[data-ready]');
  await page.screenshot({ path: path(file), ...(file.endsWith('.jpg') ? { quality: 90 } : {}) });
  await page.close();
  console.log(`Drew ${file}`);
}
await browser.close();
await server.close();
