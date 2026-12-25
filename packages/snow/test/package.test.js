import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import * as everything from '../src/index.js';

const { Snow, defineOutfit, outfitOf, outfits, snow } = everything;
const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('the package can be loaded on a server, where it does nothing', async () => {
  assert.equal(snow('#anything'), null);
  await import('../src/element.js');
});

test('the type definitions describe what is really there', async () => {
  const types = await read('types/index.d.ts');
  const named = [...types.matchAll(/^export (?:class|function|const) (\w+)/gm)].map(m => m[1]);
  assert.deepEqual(named.sort(), Object.keys(everything).sort());

  const block = name => types.split(new RegExp(`^export (?:class|interface) ${name}\\b.*\\{$`, 'm'))[1].split(/^}/m)[0];
  const methods = [...block('Snow').matchAll(/^ {2}(?!constructor)(?:readonly )?(\w+)[<(:]/gm)].map(m => m[1]);
  assert.ok(methods.length > 20);
  for (const name of methods) assert.ok(name in Snow.prototype, `Snow has ${name}`);

  const code = await read('src/stage.js') + await read('src/world.js');
  const events = [...block('SnowEvents').matchAll(/^ {2}(\w+):/gm)].map(m => m[1]);
  const emitted = [...code.matchAll(/emit\('(\w+)'/g)].map(m => m[1]);
  assert.deepEqual(events.sort(), [...new Set(emitted)].sort());

  const options = [...block('SnowOptions').matchAll(/^ {2}(\w+)\?:/gm), ...block('LiveOptions').matchAll(/^ {2}(\w+)\?:/gm)].map(m => m[1]);
  const defaults = code.match(/const DEFAULTS = \{([^}]+)\}/)[1];
  assert.deepEqual(options.sort(), [...defaults.matchAll(/(\w+):/g)].map(m => m[1]).sort());
});

test('every file in the wardrobe is listed there', async () => {
  const files = (await readdir(new URL('../src/outfits/', import.meta.url))).filter(f => !['index.js', 'shapes.js'].includes(f));
  assert.deepEqual(files.map(f => f.replace('.js', '')).sort(), outfits().map(o => o.id).sort(), 'name the file after the id, and add it to outfits/index.js');
});

test('every outfit in the wardrobe is complete', () => {
  assert.ok(outfits().length >= 6);
  for (const outfit of outfits()) {
    assert.ok(outfit.name && outfit.from && outfit.by && outfit.about, `${outfit.id} says what it is and who drew it`);
    assert.doesNotThrow(() => JSON.stringify(outfit));
    const size = JSON.stringify(outfit).length;
    assert.ok(size < 14000, `${outfit.id} stays small (${size} characters)`);
    for (const layer of [...(outfit.hat ?? []), ...(outfit.neck ?? []), ...(outfit.chest ?? [])]) {
      assert.match(layer.d, /^M[\d\s.,\-MLHVCSQTAZmlhvcsqtaz]+$/, `${outfit.id} only uses plain path commands`);
      assert.ok(!layer.d.includes('NaN'));
    }
  }
});

test('a new outfit joins the wardrobe, and mistakes are explained', () => {
  const scarf = defineOutfit({ id: 'just-a-scarf', name: 'Just a scarf', scarf: { colors: ['#123456'] } });
  assert.equal(outfitOf('just-a-scarf'), scarf);
  assert.equal(outfitOf('no-such-thing'), null);
  assert.throws(() => defineOutfit({ id: 'Bad Id', name: 'x' }), /small letters/);
  assert.throws(() => defineOutfit({ id: 'nameless' }), /name/);
  assert.throws(() => defineOutfit({ id: 'broken', name: 'Broken', hat: [{ fill: '#fff' }] }), /path in "d"/);
  assert.throws(() => defineOutfit({ id: 'ghost', name: 'Ghost', hat: [{ d: 'M0 0L1 1' }] }), /fill/);
});
