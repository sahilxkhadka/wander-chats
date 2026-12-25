// Draw an outfit: the drawing is a little JSON, the snowman next to it puts it on as you type.

import { defineOutfit, outfitOf } from 'wander-snow';
import { copy, el, save, store } from '../dom.js';
import { icon } from '../icons.js';
import { portrait } from '../weather.js';

const START = {
  id: 'my-hat',
  name: 'My hat',
  from: 'Where you live',
  by: 'your-github-name',
  about: 'One sentence about it.',
  hat: [
    { d: 'M-84 -52C-80 -150 80 -150 84 -52Z', fill: '#2f7d6b' },
    { d: 'M-104 -44Q0 -92 104 -44Q0 -66 -104 -44Z', fill: '#f4a93d' },
    { d: 'M0 -126a13 13 0 1 0 .1 0z', fill: '#f8ead2' },
  ],
  scarf: { colors: ['#2f7d6b', '#f8ead2'], pattern: 'stripes' },
  mittens: '#f4a93d',
};

/** JSON with every layer on a line of its own, which is easier to read. */
export const tidy = outfit => JSON.stringify(outfit, null, 2).replace(/\{\s+("d":[^{}]*?)\s+\}/g, (all, inside) => `{ ${inside.replace(/\s*\n\s*/g, ' ')} }`);

/** The outfit as a file for packages/snow/src/outfits. */
export function asFile(outfit) {
  const body = tidy(outfit).replace(/"([a-z]+)":/gi, '$1:').replace(/"((?:[^"\\]|\\.)*)"/g, (all, text) => (text.includes("'") ? all : `'${text}'`));
  return `export default ${body};\n`;
}

export default {
  name: 'outfit',
  title: 'Draw an outfit for the snowman',
  group: 'Make',
  icon: 'brush',
  words: ['draw', 'design', 'draw an outfit', 'draw a hat', 'design an outfit', 'design a hat', 'contribute'],
  async run(reply, { weather, send, site }) {
    await reply.think('Laying out the fabric');
    await reply.say('Change anything and he tries it on. The middle of his head is `0,0`, the top is at `0,-100`, and every layer is an SVG path. You can paste one from a drawing app.');

    const stand = el('div', { class: 'fitting' });
    const problem = el('p', { class: 'note bad', role: 'status' });
    const area = el('textarea', { class: 'draw', spellcheck: false, autocapitalize: 'off', 'aria-label': 'Outfit', value: tidy(store.get('outfit', START)) });
    let outfit = null;
    const fit = () => {
      try {
        outfit = defineOutfit(JSON.parse(area.value));
        stand.replaceChildren(portrait(outfit, 226, { full: true }));
        problem.textContent = '';
        store.set('outfit', outfit);
      } catch (error) {
        problem.textContent = error instanceof SyntaxError ? 'The JSON is not finished yet. Look for a missing comma, quote or bracket.' : error.message;
      }
    };
    area.addEventListener('input', fit);
    const button = (name, label, run) => el('button', { type: 'button', class: 'button', onclick: run }, icon(name), label);
    reply.show(el('div', { class: 'tailor' }, stand, el('div', {}, area, problem, el('div', { class: 'row' },
      button('hat', 'Wear it', () => {
        if (!outfit) return;
        weather.set({ outfit: outfit.id });
        if (!weather.here.stats.snowmen) weather.build();
        else weather.here.wear(outfit.id);
      }),
      button('copy', 'Copy as a file', () => outfit && copy(asFile(outfit), `Copied. It goes into packages/snow/src/outfits/${outfit.id}.js`)),
      button('save', 'Save', () => outfit && save(`${outfit.id}.js`, new Blob([asFile(outfit)], { type: 'text/javascript' }))),
      button('retry', 'Start from the topi', () => {
        const topi = outfitOf('topi');
        area.value = tidy({ ...topi, id: 'my-topi', name: 'My topi', by: 'your-github-name' });
        fit();
      }),
      button('trash', 'Start over', () => {
        area.value = tidy(START);
        fit();
      })))), 'An outfit editor');
    fit();
    await reply.say(site.source
      ? `Happy with it? Everyone gets to wear it if you send it in: [how that works](${site.source}/blob/main/docs/outfits.md).`
      : 'Happy with it? Copy it as a file and send it in, and everyone gets to wear it.');
    reply.chips([['See the wardrobe', '/wardrobe'], ['Put him on a postcard', '/postcard']], send);
  },
};
