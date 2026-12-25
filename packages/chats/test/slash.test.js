import assert from 'node:assert/strict';
import { test } from 'node:test';
import { builtIn } from '../src/commands/index.js';
import { guess, parse, similar, suggest } from '../src/slash.js';

const names = offer => offer.items.map(c => c.name ?? c.value);

test('a message is only a command when it starts with a slash and a name', () => {
  assert.deepEqual(parse('/storm 12'), { name: 'storm', args: '12' });
  assert.deepEqual(parse('  /Postcard  Hello\nthere '), { name: 'postcard', args: 'Hello\nthere' });
  assert.deepEqual(parse('/new'), { name: 'new', args: '' });
  for (const text of ['storm', '/ storm', '/12', 'say /storm', '/usr/bin/env', '']) assert.equal(parse(text), null, text);
});

test('the menu shows everything for a slash, and the best match first after that', () => {
  assert.deepEqual(names(suggest('/', builtIn)), builtIn.map(c => c.name));
  assert.equal(names(suggest('/s', builtIn))[0], 'snow');
  assert.equal(names(suggest('/snowm', builtIn))[0], 'snowman');
  assert.equal(names(suggest('/snow', builtIn))[0], 'snow');
  assert.ok(names(suggest('/hat', builtIn)).includes('wardrobe'), 'finds commands by other words too');
  assert.equal(suggest('/zzz', builtIn), null);
  assert.equal(suggest('hello', builtIn), null);
});

test('after a command the menu offers its options, until one is complete', () => {
  const offer = suggest('/snowman to', builtIn);
  assert.equal(offer.kind, 'options');
  assert.deepEqual(names(offer), ['topi', 'topper']);
  assert.equal(suggest('/snowman topi', builtIn), null);
  assert.equal(suggest('/storm 1', builtIn), null, 'no options, no menu');
});

test('plain words find a command', () => {
  const find = text => guess(text, builtIn);
  assert.equal(find('Build me a snowman, please!').command.name, 'snowman');
  assert.equal(find('can you make a card for my mom').command.name, 'postcard');
  assert.equal(find('let it snow').command.name, 'storm');
  assert.equal(find('how do I put this on my website?').command.name, 'snow');
  assert.deepEqual([find('a snowman with the dhaka topi').command.name, find('a snowman with the dhaka topi').args], ['snowman', 'topi']);
  assert.equal(find('what is the capital of France'), null);
});

test('typing mistakes lead to the right command', () => {
  assert.equal(similar('snowmen', builtIn)[0].name, 'snowman');
  assert.equal(similar('strom', builtIn)[0].name, 'storm');
  assert.deepEqual(similar('qwertyuiop', builtIn), []);
});
