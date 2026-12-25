// Commands that do something to the snow on this page.

import { outfitOf, outfits } from 'wander-snow';
import { el } from '../dom.js';
import { portrait } from '../weather.js';

const pick = list => list[Math.floor(Math.random() * list.length)];
const row = (...buttons) => el('div', { class: 'row' }, buttons.map(([label, run]) => el('button', { type: 'button', class: 'button', onclick: run }, label)));

export const snowman = {
  name: 'snowman',
  title: 'Build a snowman on the message box',
  group: 'Snow',
  icon: 'snowman',
  args: '[outfit]',
  words: ['build', 'frosty', 'build a snowman', 'make a snowman'],
  options: () => outfits().map(o => ({ value: o.id, label: o.name })),
  async run(reply, { args, weather, send, remember, replay }) {
    const outfit = outfitOf(args.toLowerCase()) ?? pick(outfits());
    remember(outfit.id);
    await reply.think('Rolling three snowballs');
    if (!replay) weather.build({ outfit });
    await reply.say(`Look at the message box. Today he wears: **${outfit.name}**.${outfit.about ? ` ${outfit.about}` : ''}`);
    await reply.say('Tap his head and he changes clothes. Pick him up by any ball, or throw it. There is only ever one of him: build another, and he makes room. And don’t put a fourth ball on top of him.');
    reply.chips([['Build a new one', '/snowman'], ['See all his clothes', '/wardrobe'], ['Play a round', '/toss']], send);
  },
};

export const wardrobe = {
  name: 'wardrobe',
  title: 'See everything a snowman can wear',
  group: 'Snow',
  icon: 'hat',
  words: ['outfit', 'outfits', 'clothes', 'hat', 'dress', 'wear', 'topi', 'scarf'],
  async run(reply, { weather, send }) {
    await reply.think('Opening the wardrobe');
    await reply.say('Pick something and the snowman puts it on.');
    const cards = outfits().map(outfit => {
      const card = el('button', {
        type: 'button', class: 'wearable', 'aria-pressed': 'false',
        onclick: () => {
          weather.set({ outfit: outfit.id });
          if (!weather.here.stats.snowmen) weather.build();
          cards.forEach(c => c.setAttribute('aria-pressed', String(c === card)));
        },
      }, portrait(outfit, 92), el('b', {}, outfit.name), el('span', {}, outfit.from ?? ''), outfit.by && el('small', {}, `by ${outfit.by}`));
      return card;
    });
    reply.show(el('div', { class: 'wearables' }, cards), outfits().map(o => `- ${o.name}`).join('\n'));
    await reply.say('Is something from where you live missing? Draw it with `/outfit`. It is one small file.');
    reply.chips([['Draw an outfit', '/outfit'], ['Build a snowman', '/snowman']], send);
  },
};

export const storm = {
  name: 'storm',
  title: 'Blow up a snowstorm',
  group: 'Snow',
  icon: 'wind',
  args: '[seconds]',
  words: ['blizzard', 'snowstorm', 'let it snow', 'more snow', 'wind', 'windy'],
  async run(reply, { args, weather, send, remember, replay }) {
    const seconds = Math.min(60, Math.max(3, parseInt(args, 10) || 12));
    remember(String(seconds));
    await reply.think('Checking the sky over the Himalaya');
    if (!replay) weather.here.storm(seconds);
    await reply.say(`Here it comes, ${seconds} seconds of it. The snow gets deeper while it blows, so this is the time to roll a big one.`);
    reply.show(row(
      ['Harder', () => weather.here.storm(seconds, 1.7)],
      ['Turn the wind', () => {
        weather.set({ wind: -(weather.state.wind || 0.12) });
        weather.here.storm(seconds);
      }],
      ['Calm it down', () => weather.here.storm(1.4, 0.3)],
    ));
    reply.chips([['Build a snowman in it', '/snowman'], ['Shake the page', '/shake']], send);
  },
};

export const shake = {
  name: 'shake',
  title: 'Shake the page like a snow globe',
  group: 'Snow',
  icon: 'globeShake',
  words: ['snow globe', 'globe', 'shake it', 'earthquake'],
  async run(reply, { weather, send, replay }) {
    await reply.think('Hold on to something', 500);
    if (!replay) weather.here.shake();
    await reply.say('Everything that was lying there is in the air now. Give it a moment to settle.');
    reply.show(row(['Shake again', () => weather.here.shake(1.3)]));
    reply.chips([['Build a snowman', '/snowman'], ['Start a storm', '/storm']], send);
  },
};

export const melt = {
  name: 'melt',
  title: 'Bring on spring',
  group: 'Snow',
  icon: 'drop',
  words: ['spring', 'summer', 'sun', 'thaw', 'warm', 'melt the snow', 'clear the snow'],
  async run(reply, { weather, send, replay }) {
    await reply.think('Turning up the sun');
    if (!replay) weather.here.melt(5);
    await reply.say('Spring came early. It starts snowing again by itself in a few seconds. If you want it to stay away, the snowflake button at the top turns it off.');
    reply.chips([['Start over with a snowman', '/snowman'], ['Bring a storm', '/storm']], send);
  },
};
