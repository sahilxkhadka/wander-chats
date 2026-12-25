import { $, el, store } from '../dom.js';
import { icon } from '../icons.js';
import { Kites } from '../kites.js';

let game = null;

export default {
  name: 'toss',
  title: 'Bring down kites with snowballs',
  group: 'Snow',
  icon: 'target',
  words: ['game', 'play', 'play a game', 'kite', 'kites', 'throw', 'snowball', 'fight'],
  async run(reply, { weather, send, replay }) {
    await reply.think('Packing snowballs');
    await reply.say('Thirty seconds, and a sky full of kites. Click or tap a kite and a snowball flies at it, or roll your own and throw it. Small kites pay more. The golden one pays best, and in Kathmandu you would shout **changa chait!** when it goes down.');

    const line = el('p', {});
    const again = el('button', { type: 'button', class: 'button strong', onclick: () => play() }, icon('play'), el('span', {}, 'Play'));
    const say = result => {
      const best = store.get('best', 0);
      line.textContent = result
        ? `${result.points} points, ${result.kites} ${result.kites === 1 ? 'kite' : 'kites'} with ${result.thrown} ${result.thrown === 1 ? 'throw' : 'throws'}. ${result.record ? 'That is your best yet!' : `Your best is ${best}.`}`
        : best ? `Your best so far is ${best} points.` : 'No best score yet.';
      again.lastChild.textContent = result ? 'Play again' : 'Play';
    };
    const play = () => {
      game?.end();
      weather.here.nudge(0, 0);
      game = new Kites({ weather, floor: () => $('composer').getBoundingClientRect(), onEnd: say });
      $('message').blur();
    };
    reply.show(el('div', { class: 'scoreboard' }, icon('target'), line, again));
    say();
    reply.chips([['Build a snowman first', '/snowman'], ['See the wardrobe', '/wardrobe']], send);
    if (!replay) {
      await reply.pause(900);
      play();
    }
  },
};
