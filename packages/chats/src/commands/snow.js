// The snow as a package: sliders that change this page and write the code for yours.

import { outfits, palettes } from 'wander-snow';
import { el } from '../dom.js';

const START = { amount: 0.5, wind: 0.1, depth: 20, palette: 'auto', outfit: 'any', snowman: false };
const js = value => (typeof value === 'string' ? `'${value}'` : String(value));

/** Only the options that differ from what the package does by itself. */
const chosen = options => Object.entries(options).filter(([name, value]) => value !== START[name]);

export function snippets(options) {
  const list = chosen(options);
  const tag = list.map(([name, value]) => (value === true ? ` data-${name}` : ` data-${name}="${value}"`)).join('');
  const element = list.map(([name, value]) => (value === true ? ` ${name}` : ` ${name}="${value}"`)).join('');
  const props = list.map(([name, value]) => (value === true ? ` ${name}` : typeof value === 'string' ? ` ${name}="${value}"` : ` ${name}={${value}}`)).join('');
  const object = list.length ? `, {\n${list.map(([name, value]) => `  ${name}: ${js(value)},\n`).join('')}}` : '';
  return [
    {
      name: 'HTML', lang: 'html', code: `<!doctype html>
<meta name="viewport" content="width=device-width">
<style>
  body { display: grid; place-items: center; height: 100vh; margin: 0; background: #111a42 }
  #box { width: min(420px, 84vw); height: 90px; border-radius: 16px; background: #1d2859 }
</style>

<div id="box"></div>

<script src="https://cdn.jsdelivr.net/npm/wander-snow" data-on="#box"${tag}></script>`,
    },
    {
      name: 'JavaScript', lang: 'js', code: `// npm install wander-snow
import { snow } from 'wander-snow';

const weather = snow('#box'${object});

// Things you can do with it later:
weather.storm(8);
weather.buildSnowman({ outfit: 'topi' });
weather.on('snowman', () => console.log('Someone built a snowman'));`,
    },
    {
      name: 'React', lang: 'jsx', code: `// npm install wander-snow
import { Snowfall } from 'wander-snow/react';

export function Composer() {
  return (
    <Snowfall${props}>
      <textarea placeholder="Write something" />
    </Snowfall>
  );
}`,
    },
    {
      name: 'Element', lang: 'html', code: `<!-- npm install wander-snow -->
<script type="module">
  import 'wander-snow/element';
</script>

<wander-snow${element}>
  <div class="box">Snow settles on whatever is in here</div>
</wander-snow>`,
    },
  ];
}

export default {
  name: 'snow',
  title: 'Put this snow on your own site',
  group: 'Make',
  icon: 'code',
  words: ['install', 'npm', 'package', 'code for the snow', 'my site', 'my website', 'embed', 'react'],
  async run(reply, { weather, send, site }) {
    await reply.think('Catching a few flakes');
    await reply.say('This snow is a small package called `wander-snow`. Move something here: the snow on this page follows, and so does the code.');

    // Left alone, the package picks moonlight on dark pages such as this one, and daylight on light ones.
    const { amount, wind, palette } = weather.state;
    const options = { ...START, amount, wind, palette: palette === 'moon' ? 'auto' : palette };
    let card;
    const change = (name, value) => {
      options[name] = value;
      if (name !== 'snowman') weather.set({ [name]: value === 'auto' ? 'moon' : value });
      snippets(options).forEach((file, i) => card?.set(i, file.code));
    };
    const slider = (label, name, min, max, step) => {
      const value = el('output', {}, String(options[name]));
      const input = el('input', {
        type: 'range', min, max, step, value: options[name], 'aria-label': label,
        oninput: () => {
          change(name, Number(input.value));
          value.textContent = input.value;
        },
      });
      return el('label', { class: 'slider' }, el('span', {}, label, value), input);
    };
    const select = (label, name, choices) => el('label', { class: 'choice' }, el('span', {}, label), el('select', {
      'aria-label': label, onchange: e => change(name, e.target.value),
    }, choices.map(([value, text]) => el('option', { value, selected: value === options[name] }, text))));

    reply.show(el('div', { class: 'controls' },
      slider('Snowfall', 'amount', 0, 1, 0.05),
      slider('Wind', 'wind', -1, 1, 0.05),
      slider('Depth', 'depth', 6, 40, 1),
      select('Light', 'palette', [['auto', 'Fits the page'], ...Object.keys(palettes).map(id => [id, id[0].toUpperCase() + id.slice(1)])]),
      select('Outfit', 'outfit', [['any', 'Surprise me'], ...outfits().map(o => [o.id, o.name])]),
      el('label', { class: 'choice check' }, el('span', {}, 'Start with a snowman'), el('input', {
        type: 'checkbox', checked: options.snowman, onchange: e => change('snowman', e.target.checked),
      }))));
    card = await reply.code(snippets(options), { run: true, height: 330 });

    await reply.say('It has no dependencies, keeps still for people who ask for less motion, and sleeps when the tab is hidden.'
      + (site.published ? '' : ' One catch: it is not on npm yet, so the code above starts working once it is. **Run** already works here.'));
    reply.chips([['Draw an outfit for it', '/outfit'], ['More code to play with', '/code'], ['Try a storm', '/storm']], send);
  },
};
