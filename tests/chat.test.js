// The app as it ships, used the way people use it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { builtIn } from '../packages/chats/src/commands/index.js';
import site from '../packages/chats/src/site.js';
import { browser } from './browser.js';

const open = browser();
const APP = '/packages/chats/dist/index.html';
// Without motion, answers are there at once, which keeps these tests short.
const still = { reducedMotion: 'reduce' };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

const ask = async (page, text) => {
  await page.fill('#message', text);
  await page.keyboard.press('Escape');
  await page.click('#send');
  await page.locator('.answer').last().locator('.acts').waitFor();
};
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('the start page shows the projects and links from site.js, and nothing is wider than the screen', async t => {
  for (const context of [{}, phone, { ...phone, viewport: { width: 360, height: 640 } }]) {
    const page = await open(t, APP, { ...still, ...context });
    assert.deepEqual(await page.locator('#projects .card').evaluateAll(cards => cards.map(c => c.href.replace(/\/$/, ''))), site.projects.map(p => p.url));
    assert.deepEqual(await page.locator('#links nav a').evaluateAll(links => links.map(a => a.getAttribute('href'))), site.links.map(l => l.url));
    assert.equal(await page.locator('a[target=_blank]:not([rel~=noopener])').count(), 0);
    assert.equal(await sideways(page), 0);
  }
});

test('every button does something, and says what', async t => {
  const page = await open(t, APP, still);
  const names = await page.locator('button:visible').evaluateAll(list => list.filter(b => !b.disabled).map((b, i) => {
    b.dataset.nr = i;
    return b.getAttribute('aria-label') || b.textContent.trim() || b.title;
  }));
  assert.ok(names.length >= 9);
  for (const [i, name] of names.entries()) {
    assert.ok(name, `button ${i} has a name`);
    await page.reload();
    const button = page.locator('button:visible:enabled').nth(i);
    const look = () => page.evaluate(() => document.body.outerHTML);
    const before = await look();
    await button.click();
    await page.waitForTimeout(60);
    assert.notEqual(await look(), before, `"${name}" changes something`);
  }
});

test('typing a slash opens the menu, and the keyboard is enough to use it', async t => {
  const page = await open(t, APP, still);
  await page.waitForFunction(() => document.activeElement.id === 'message');
  await page.keyboard.type('/');
  assert.equal(await page.locator('#slash [role=option]').count(), builtIn.length);
  await page.keyboard.type('sno');
  assert.match(await page.locator('#slash [aria-selected=true]').textContent(), /\/snow/);
  await page.keyboard.press('ArrowDown');
  assert.match(await page.locator('#slash [aria-selected=true]').textContent(), /\/snowman/);
  await page.keyboard.press('Tab');
  assert.match(await page.inputValue('#message'), /^\/snowman/);
  await page.keyboard.type('topi');
  await page.keyboard.press('Enter');
  await page.locator('.answer .acts').waitFor();
  assert.match(await page.locator('.said').textContent(), /\/snowman topi/);
});

for (const [where, context] of [['a computer', {}], ['a phone', phone]]) {
  test(`every command answers on ${where}`, async t => {
    const page = await open(t, APP, { ...still, ...context });
    for (const command of builtIn.filter(c => c.name !== 'new')) {
      await ask(page, `/${command.name}`);
      const answer = page.locator('.answer').last();
      assert.ok((await answer.innerText()).length > 20, `/${command.name} says something`);
      assert.equal(await answer.locator('.note.bad:not(:empty)').count(), 0, `/${command.name} works`);
      assert.equal(await sideways(page), 0, `/${command.name} fits the screen`);
    }
  });
}

test('the code that /snow hands out makes it snow', async t => {
  const page = await open(t, APP, {
    ...still,
    // Some hosts do not let a preview load files itself.
    setup: page => page.route('**/wander-snow.min.js', route => (route.request().frame() === page.mainFrame() ? route.fallback() : route.abort())),
  });
  await ask(page, '/snow');
  await page.getByRole('button', { name: 'Run' }).click();
  await page.frameLocator('.preview iframe').locator('canvas.wander-snow').waitFor({ state: 'attached' });
  const code = (await page.locator('.code pre').innerText()).trim();
  assert.match(code, /cdn\.jsdelivr\.net\/npm\/wander-snow/);
  const other = await open(t, '/tests/lab.html');
  await other.setContent(code.replace('https://cdn.jsdelivr.net/npm/wander-snow', '/packages/snow/dist/wander-snow.min.js'));
  await other.waitForSelector('canvas.wander-snow');
});

test('chats are kept in this browser, unless they are off the record', async t => {
  const page = await open(t, APP, still);
  await ask(page, '/links');
  await ask(page, '/projects');
  await page.reload();
  await page.click('#open-side');
  assert.equal(await page.locator('.side-item').count(), 1);
  await page.click('.side-item .side-row');
  await page.locator('.answer').nth(1).waitFor();
  assert.equal(await page.locator('.said').count(), 2);

  await page.click('#secret');
  await ask(page, '/help');
  await page.reload();
  await page.click('#open-side');
  assert.equal(await page.locator('.side-item').count(), 1, 'the secret one is gone');
  await page.click('.side-delete');
  assert.equal(await page.locator('.side-item').count(), 0);
});

test('a question can be edited, an answer frozen and found again', async t => {
  const page = await open(t, APP, still);
  await ask(page, '/links');
  await page.click('.freeze');
  await ask(page, '/frozen');
  assert.match(await page.locator('.answer').last().innerText(), /Say hello/);
  await page.locator('.question').first().hover();
  await page.locator('.question [aria-label=Edit]').first().click();
  assert.equal(await page.inputValue('#message'), '/links');
  await ask(page, '/projects');
  assert.equal(await page.locator('.said').count(), 1, 'the chat goes on from the edited question');
});

test('small talk gets an answer from the page itself, and what people type stays text', async t => {
  const outside = [];
  const page = await open(t, APP, {
    ...still,
    setup: page => page.on('request', request => new URL(request.url()).hostname !== '127.0.0.1' && !/^(blob|data):/.test(request.url()) && outside.push(request.url())),
  });
  await ask(page, 'Hello');
  await page.locator('.answer .chip').first().click();
  await page.locator('.answer .acts').nth(1).waitFor();
  assert.equal(await page.locator('.said').count(), 2, 'a suggestion is sent like any other message');
  await ask(page, '<img src=x onerror="window.oops = 1"> **what is this**');
  assert.equal(await page.locator('#messages img').count(), 0);
  assert.equal(await page.evaluate(() => window.oops), undefined);
  assert.match(await page.locator('.said').last().textContent(), /<img src=x/);
  assert.deepEqual(outside, [], 'nothing on this page talks to anyone else');
});

test('the snow along the bottom never covers the links, and the light changes the whole page', async t => {
  const page = await open(t, APP, { viewport: { width: 1440, height: 860 } });
  await page.waitForSelector('#peaks.there');
  const clear = () => page.evaluate(() => {
    const [canvas] = document.querySelectorAll('canvas.wander-snow');
    const scale = canvas.width / innerWidth;
    const { left, right, bottom } = document.querySelector('#links nav').getBoundingClientRect();
    const row = y => canvas.getContext('2d').getImageData(left * scale, y * scale, (right - left) * scale, 1).data.filter((_, i) => i % 4 === 3);
    return [Math.max(...row(bottom - 2)), Math.min(...row(innerHeight - 3))];
  });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas.wander-snow');
    return canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height - 3, 1, 1).data[3] === 255;
  });
  assert.deepEqual(await clear(), [0, 255]);
  const high = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--high'));
  const before = await high();
  await page.click('#snow-button');
  await page.getByRole('radio', { name: 'Aurora' }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.sky), 'aurora');
  await page.waitForTimeout(1000);
  assert.notEqual(await high(), before);
  await page.reload();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.sky), 'aurora', 'and it stays that way');
});

test('snow can be switched off, and stays off', async t => {
  const page = await open(t, APP);
  await page.waitForSelector('canvas.wander-snow');
  await page.click('#snow-button');
  await page.click('.switch');
  assert.equal(await page.locator('canvas.wander-snow').count(), 0);
  await page.reload();
  await page.waitForSelector('#snow-button.off');
  assert.equal(await page.locator('canvas.wander-snow').count(), 0);
});
