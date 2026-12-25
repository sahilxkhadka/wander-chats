import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defineOutfit, outfits } from 'wander-snow';
import { asMarkdown } from '../src/commands/chat.js';
import { SNIPPETS } from '../src/commands/code.js';
import * as own from '../src/commands/command.js';
import { builtIn } from '../src/commands/index.js';
import * as outfit from '../src/commands/outfit.js';
import { snippets } from '../src/commands/snow.js';
import { iconNames } from '../src/icons.js';
import site from '../src/site.js';

const load = async code => (await import(`data:text/javascript,${encodeURIComponent(code)}`)).default;

test('every command says what it is', () => {
  assert.equal(new Set(builtIn.map(c => c.name)).size, builtIn.length, 'names are unique');
  for (const command of builtIn) {
    assert.match(command.name, /^[a-z][a-z-]+$/);
    assert.ok(command.title.length > 8 && command.title.length < 60, `/${command.name} needs a short title`);
    assert.ok(iconNames.lines.includes(command.icon), `/${command.name} uses an icon that does not exist: ${command.icon}`);
    assert.ok(command.group, `/${command.name} needs a group`);
    assert.equal(typeof command.run, 'function');
    for (const option of command.options?.() ?? []) assert.ok(option.value && option.label);
  }
});

test('the site file only names icons and pictures that exist', async () => {
  const { access } = await import('node:fs/promises');
  for (const link of site.links) {
    assert.ok([...iconNames.brands, ...iconNames.lines].includes(link.icon), link.icon);
    assert.equal(new URL(link.url).protocol, 'https:');
  }
  for (const project of site.projects) await access(new URL(`../${project.picture}`, import.meta.url));
});

test('/snow writes only the options that matter', () => {
  const [html, js, react, element] = snippets({ amount: 0.5, wind: 0.1, depth: 20, palette: 'auto', outfit: 'any', snowman: false }).map(f => f.code);
  assert.match(html, /data-on="#box"><\/script>/);
  assert.match(js, /snow\('#box'\);/);
  assert.match(react, /<Snowfall>/);
  assert.match(element, /<wander-snow>/);
  const changed = snippets({ amount: 0.8, wind: -0.4, depth: 20, palette: 'dawn', outfit: 'topi', snowman: true }).map(f => f.code);
  assert.match(changed[0], /data-on="#box" data-amount="0.8" data-wind="-0.4" data-palette="dawn" data-outfit="topi" data-snowman>/);
  assert.match(changed[1], /amount: 0.8,\n  wind: -0.4,\n  palette: 'dawn',\n  outfit: 'topi',\n  snowman: true,/);
  assert.match(changed[2], /<Snowfall amount=\{0.8\} wind=\{-0.4\} palette="dawn" outfit="topi" snowman>/);
});

test('every snippet is a whole page of its own', () => {
  for (const { id, code, label, about } of SNIPPETS) {
    assert.ok(id && label && about);
    assert.match(code, /^<!doctype html>/);
    assert.equal(code.match(/<script/g).length, code.match(/<\/script>/g).length);
  }
});

test('a command of your own turns into a file that does the same', async () => {
  const data = { name: 'chiya', title: "Aama's tea", think: 'Boiling', does: 'storm', says: 'It`s ${ready}\nCome in.', code: "alert('hi')" };
  const command = await load(own.asFile(data));
  assert.equal(command.name, 'chiya');
  assert.equal(command.title, "Aama's tea");
  const calls = [];
  const reply = { think: t => calls.push(['think', t]), say: t => calls.push(['say', t]), code: f => calls.push(['code', f[0].code]) };
  const weather = { here: { storm: s => calls.push(['storm', s]) } };
  await command.run(reply, { weather, replay: false });
  assert.deepEqual(calls, [['think', 'Boiling'], ['storm', 8], ['say', data.says], ['code', data.code]]);
  calls.length = 0;
  await command.run(reply, { weather, replay: true });
  assert.ok(!calls.some(([what]) => what === 'storm'), 'opening an old chat does not start a storm again');
});

test('a drawn outfit turns into a file that the package accepts', async () => {
  for (const one of outfits().filter(o => ![...(o.hat ?? []), ...(o.neck ?? []), ...(o.chest ?? [])].some(l => typeof l === 'function'))) {
    const drawn = JSON.parse(outfit.tidy(one));
    assert.deepEqual(drawn, JSON.parse(JSON.stringify(one)));
    const file = await load(outfit.asFile({ ...drawn, id: `copy-${one.id}`, about: "It's warm" }));
    assert.deepEqual(file, { ...drawn, id: `copy-${one.id}`, about: "It's warm" });
    defineOutfit(file);
  }
});

test('a chat can be taken along as Markdown', () => {
  const text = asMarkdown({ title: 'Tea', messages: [{ role: 'user', text: 'Hi' }, { role: 'assistant', text: 'Hello **you**' }] }, 'Wander Chats');
  assert.equal(text, '# Tea\n\n**You**\n\nHi\n\n---\n\n**Wander Chats**\n\nHello **you**\n');
});
