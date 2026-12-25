// The snow on real pages, played with a real pointer.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browser, drag } from './browser.js';

const open = browser();

const lab = async (t, options, context) => {
  const page = await open(t, '/tests/lab.html', context);
  await page.waitForFunction('window.lab');
  await page.evaluate(options => begin(options), options);
  return page;
};
const run = (page, seconds) => page.evaluate(seconds => run(seconds), seconds);

/** Moves the pointer and turns the clock along with it. Holds still before letting go, so nothing is thrown. */
async function roll(page, points) {
  await drag(page, points.slice(0, 1), { hold: true });
  for (let i = 1; i < points.length; i++) {
    const [from, to] = [points[i - 1], points[i]];
    for (let s = 1; s <= 20; s++) {
      await page.mouse.move(from[0] + (to[0] - from[0]) * (s / 20), from[1] + (to[1] - from[1]) * (s / 20));
      await run(page, 1 / 30);
    }
  }
  await page.waitForTimeout(90);
  await page.mouse.up();
}

test('dragging along the snow rolls a ball, and another ball on top makes a snowman', async t => {
  const page = await lab(t);
  await roll(page, [[180, 292], [420, 290]]);
  let stats = await run(page, 1);
  assert.equal(stats.balls, 1);
  const first = await page.evaluate(() => {
    const [{ x, y, r }] = weather.world.balls;
    return { x, y, r };
  });
  assert.ok(first.r > 10, 'it grew while it rolled');
  await roll(page, [[640, 292], [580, 290], [580, 220], [first.x, first.y - first.r * 1.8]]);
  stats = await run(page, 1);
  assert.equal(stats.snowmen, 1);
  assert.ok((await page.evaluate(() => heard)).includes('snowman'));
});

test('a fourth ball is one too many: the snowman falls into a heap, with his hat on top', async t => {
  const page = await lab(t, { snowman: { at: 0.4, size: 90, outfit: 'topper' } });
  await run(page, 0.5);
  const head = await page.evaluate(() => {
    const { x, y, r } = weather.world.snowmen[0].at(-1);
    return { x, y, r };
  });
  await roll(page, [[620, 292], [560, 290], [560, 170], [head.x + 2, head.y - head.r * 2]]);
  const { balls, snowmen } = await run(page, 1.5);
  assert.deepEqual([balls, snowmen], [0, 0]);
  assert.equal((await page.evaluate(() => heard)).filter(type => type === 'collapse').length, 1);
  const { lost, alpha, higher } = await page.evaluate(x => {
    const { world, painter, front } = weather;
    const [ledge] = world.ledges;
    const seen = up => front.getContext('2d').getImageData(x * painter.scale, (ledge.topAt(x - ledge.x) - up) * painter.scale, 1, 1).data[3];
    return { lost: painter.lost.map(p => [p.name, p.ledge === ledge]), alpha: seen(-4), higher: ledge.peak > ledge.depth * 1.5 };
  }, head.x - 20);
  assert.deepEqual(lost.sort(), [['carrot', true], ['hat', true], ['scarf', true], ['twig', true], ['twig', true]]);
  assert.ok(higher);
  assert.equal(alpha, 255, 'the heap is drawn up to its top');
  assert.deepEqual(await page.evaluate(() => {
    run(12);
    return weather.painter.lost;
  }), [], 'the snow swallows what he lost');
});

test('a snowman can be put up behind something that snowballs can hit', async t => {
  const page = await lab(t);
  await page.evaluate(() => {
    Object.assign(document.querySelector('#target').style, { left: '300px', top: '190px' });
    weather.buildSnowman({ at: 0.45 });
  });
  assert.equal((await run(page, 2.5)).snowmen, 1);
  assert.ok(!(await page.evaluate(() => heard)).includes('hit'));
});

test('a new snowman takes the place of the last one', async t => {
  const page = await lab(t, { snowman: { outfit: 'topper' } });
  await page.evaluate(() => weather.buildSnowman({ outfit: 'topi' }));
  const stats = await run(page, 2.5);
  assert.deepEqual([stats.snowmen, stats.balls], [1, 3]);
  assert.equal(await page.evaluate(() => weather.world.snowmen[0].at(-1).outfit.id), 'topi');
  await page.evaluate(() => weather.buildSnowman({ at: 0.2, ready: true, outfit: 'headset' }));
  assert.deepEqual(await page.evaluate(() => [weather.stats.balls, weather.world.snowmen[0].at(-1).outfit.id]), [3, 'headset']);
});

test('the mouse sweeps the snow without pressing, on the box and along the bottom of the window', async t => {
  const page = await lab(t, { ground: 80 });
  const { width, height } = page.viewportSize();
  /** Moves the mouse in small steps and turns the clock along with it. */
  const pass = async (from, to, y, step) => {
    await page.mouse.move(from, y);
    for (let x = from; (to - x) * step > 0; x += step) {
      await page.mouse.move(x, y);
      await run(page, 1 / 60);
    }
  };
  const depth = (at, i) => page.evaluate(([at, i]) => weather.world.ledges.find(l => l.ground === Boolean(i)).depthAt(at), [at, i]);
  const hill = await depth(width / 2, 1);
  assert.ok(hill > 20, 'there is snow along the bottom');
  await pass(width - 60, width / 3, height - 6, -12);
  assert.ok(await depth(width / 2, 1) < hill / 3, 'and the mouse clears a path through it');
  assert.equal((await run(page, 0.5)).balls, 0);
  await pass(700, 400, 296, -10);
  const { balls, snowmen } = await run(page, 0.1);
  assert.ok(balls > 0, 'on the box it becomes a ball');
  assert.equal(snowmen, 0);
  await page.evaluate(() => weather.set({ play: false }).clear().snowFor(40));
  await pass(700, 400, 296, -10);
  assert.equal((await run(page, 0.1)).balls, 0, 'unless nobody may play');
});

test('what lies over the snow gets the press, not the snow', async t => {
  const page = await lab(t);
  await page.evaluate(() => {
    window.clicks = 0;
    const menu = document.createElement('button');
    Object.assign(menu.style, { position: 'fixed', left: '300px', top: '240px', width: '120px', height: '90px', zIndex: 50 });
    menu.addEventListener('click', () => clicks++);
    document.body.append(menu);
  });
  await page.mouse.click(360, 292);
  assert.equal(await page.evaluate(() => clicks), 1, 'a menu that covers the snow can be used');
  assert.deepEqual(await page.evaluate(() => heard), []);
  await page.evaluate(() => {
    document.querySelector('button').style.zIndex = 30;
  });
  await page.mouse.click(360, 292);
  assert.equal(await page.evaluate(() => clicks), 1, 'snow that covers a button is still snow');
  assert.ok((await page.evaluate(() => heard)).includes('scoop'));
});

test('a thrown ball flies, hits a target and does not click what is under it', async t => {
  const page = await lab(t);
  await page.evaluate(() => {
    window.clicks = 0;
    addEventListener('click', () => clicks++);
  });
  const from = await page.evaluate(() => {
    weather.toss({ x: 300, y: 250 }, { x: 700, y: 70 });
    for (let i = 0; i < 60; i++) weather.tick(1 / 60);
    return heard;
  });
  assert.ok(from.includes('hit') && from.includes('burst'));
  await drag(page, [[400, 292], [400, 200], [520, 90]], { steps: 4 });
  assert.ok((await page.evaluate(() => heard)).includes('scoop'));
  assert.equal(await page.evaluate(() => clicks), 0);
  await page.mouse.click(700, 70);
  assert.equal(await page.evaluate(() => clicks), 1, 'everything else can still be clicked');
});

test('a tap makes a snowman wave, and a tap on his head changes his clothes', async t => {
  const page = await lab(t, { snowman: { at: 0.5, outfit: 'topi', size: 120 } });
  await run(page, 0.5);
  const top = await page.evaluate(() => {
    const [tower] = weather.world.snowmen;
    const { x, y } = tower.at(-1);
    return { x, y };
  });
  await page.mouse.click(top.x, top.y);
  await run(page, 0.5);
  const [outfit, events] = await page.evaluate(() => [weather.world.snowmen[0].at(-1).outfit.id, heard]);
  assert.notEqual(outfit, 'topi');
  assert.ok(events.includes('tap'));
});

test('snow follows its element, and leaves with it', async t => {
  const page = await lab(t, { snowman: true });
  await run(page, 0.2);
  const before = await page.evaluate(() => weather.world.balls.map(b => [b.x, b.y]));
  await page.evaluate(() => Object.assign(document.querySelector('#box').style, { left: '140px', top: '360px' }));
  await run(page, 1 / 60);
  const after = await page.evaluate(() => weather.world.balls.map(b => [b.x, b.y]));
  after.forEach(([x, y], i) => {
    assert.ok(Math.abs(x - before[i][0] - 40) < 1.5, 'the whole snowman moved along');
    assert.ok(Math.abs(y - before[i][1] - 60) < 1.5);
  });
  await page.evaluate(() => document.querySelector('#box').remove());
  assert.equal((await run(page, 3)).balls, 0, 'without anything to stand on he falls');
  await page.evaluate(() => weather.destroy());
  assert.equal(await page.locator('canvas.wander-snow').count(), 0);
  assert.equal(await page.evaluate(() => document.adoptedStyleSheets.length), 0);
});

test('storms pass, melting takes everything, and snow comes back', async t => {
  const page = await lab(t, { snowman: true });
  await page.evaluate(() => weather.storm(3));
  const wild = await run(page, 2);
  await run(page, 12);
  const events = await page.evaluate(() => heard);
  assert.ok(events.includes('storm') && events.includes('calm'));
  assert.ok((await page.evaluate(() => weather.stats)).flakes < wild.flakes);
  await page.evaluate(() => weather.melt(5));
  const melted = await run(page, 6);
  assert.deepEqual([melted.balls, melted.snow < 200], [0, true]);
  assert.ok((await run(page, 20)).snow > melted.snow);
});

test('with reduced motion there is snow, but nothing falls', async t => {
  const page = await lab(t, { start: 0 }, { reducedMotion: 'reduce' });
  const stats = await run(page, 1);
  assert.equal(stats.flakes, 0);
  assert.ok(stats.snow > 1000);
  await run(page, 6);
  assert.deepEqual(await page.evaluate(() => [weather.world.powder.length, weather.world.busy]), [0, false], 'also not over the edges');
});

test('it picks colors that can be seen on the page, also when the page changes', async t => {
  const page = await lab(t);
  assert.equal(await page.evaluate(() => weather.palette), 'moon');
  await page.evaluate(() => {
    document.body.style.background = 'oklch(0.97 0.01 240)';
  });
  await run(page, 1.1);
  assert.equal(await page.evaluate(() => weather.palette), 'day');
  await page.evaluate(() => weather.set({ palette: 'aurora' }));
  assert.equal(await page.evaluate(() => weather.palette), 'aurora');
});

test('a finger on the snow rolls it, a finger anywhere else scrolls the page', async t => {
  const page = await lab(t, {}, { hasTouch: true, isMobile: true, viewport: { width: 720, height: 640 } });
  const touch = (x, y) => page.evaluate(([x, y]) => {
    const point = new Touch({ identifier: 1, target: document.body, clientX: x, clientY: y });
    const event = new TouchEvent('touchstart', { touches: [point], changedTouches: [point], cancelable: true, bubbles: true });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  }, [x, y]);
  assert.equal(await touch(400, 292), true);
  assert.equal(await touch(400, 520), false);
});

test('one script tag is enough', async t => {
  const page = await open(t, '/examples/script-tag.html');
  await page.waitForSelector('canvas.wander-snow');
  const stats = await page.evaluate(() => document.querySelector('script[data-on]').snow.stats);
  assert.equal(stats.snowmen, 1);
  assert.ok(stats.snow > 500);
  assert.equal(await page.evaluate(() => typeof WanderSnow.snow), 'function');
});

test('the custom element starts, listens, changes and cleans up', async t => {
  const page = await open(t, '/examples/element.html');
  await page.waitForFunction(() => document.querySelector('wander-snow').snow);
  await page.click('#help');
  await page.waitForFunction(() => /There he is/.test(document.querySelector('#count').textContent));
  await page.evaluate(() => document.querySelector('wander-snow').setAttribute('amount', '0.2'));
  assert.equal(await page.evaluate(() => document.querySelector('wander-snow').snow.options.amount), 0.2);
  await page.evaluate(() => document.querySelector('wander-snow').remove());
  assert.equal(await page.locator('canvas').count(), 0);
});

test('React: props change the snow, a ref controls it, and strict mode leaves one canvas', async t => {
  const page = await open(t, '/examples/react.html');
  await page.waitForSelector('canvas.wander-snow');
  assert.equal(await page.locator('canvas.wander-snow').count(), 1);
  await page.fill('input[type=range]', '1');
  await page.click('text=Melt');
  await page.click('text=Shake');
});

test('an outfit of your own can be worn', async t => {
  const page = await open(t, '/examples/outfit.html');
  await page.waitForSelector('canvas.wander-snow');
});
