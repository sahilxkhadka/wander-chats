// A postcard to send: mountains, a snowman and your words, as a picture.

import { drawSnowman, outfitOf, outfits } from 'wander-snow';
import { el, save, toast } from '../dom.js';
import { icon } from '../icons.js';
import { range, SKIES, view } from '../scene.js';

const WIDTH = 1200, HEIGHT = 800, FRAME = 34;

/** The same picture for the same words, so that a postcard never changes behind your back. */
function dice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrap(ctx, text, width) {
  const lines = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(longer).width > width) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    lines.push(line);
  }
  return lines;
}

const ranges = new Map();

export function draw(canvas, seen, { text, sky = 'moon', outfit = 'topi', name = '' }) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const look = SKIES[sky];
  const roll = dice(23);

  ctx.fillStyle = '#f7f3ea';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.beginPath();
  ctx.rect(FRAME, FRAME, WIDTH - FRAME * 2, HEIGHT - FRAME * 2);
  ctx.clip();

  const air = ctx.createLinearGradient(0, FRAME, 0, HEIGHT * 0.78);
  air.addColorStop(0, look.top);
  air.addColorStop(1, look.low);
  ctx.fillStyle = air;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = roll() * 0.7;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(roll() * WIDTH, roll() ** 1.6 * HEIGHT * 0.5, 0.7 + roll() * 1.3, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (sky === 'aurora') {
    ctx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      for (let x = 0; x < WIDTH; x += 5) {
        const y = 170 + band * 46 + Math.sin(x * 0.006 + band * 1.7) * 60 + Math.sin(x * 0.017 + band) * 16;
        const tall = 130 + Math.sin(x * 0.011 + band * 2) * 60;
        const glow = ctx.createLinearGradient(0, y - tall, 0, y + 24);
        glow.addColorStop(0, 'rgba(90,120,220,0)');
        glow.addColorStop(0.75, 'rgba(70,220,170,.12)');
        glow.addColorStop(1, 'rgba(70,220,170,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x, y - tall, 5, tall + 24);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  } else {
    const [x, y, r] = sky === 'dawn' ? [470, 470, 46] : [930, 150, 38];
    const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 6);
    glow.addColorStop(0, `${look.light}66`);
    glow.addColorStop(1, `${look.light}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = look.light;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }

  if (!ranges.has(sky)) ranges.set(sky, range(seen, look));
  ctx.drawImage(ranges.get(sky), 0, 262);

  const ground = ctx.createLinearGradient(0, 560, 0, HEIGHT);
  ground.addColorStop(0, look.sun);
  ground.addColorStop(1, look.shade);
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, 650);
  ctx.bezierCurveTo(260, 590, 520, 690, 760, 650);
  ctx.bezierCurveTo(920, 622, 1060, 628, WIDTH, 660);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.fill();
  const shadow = ctx.createRadialGradient(0, 0, 10, 0, 0, 130);
  shadow.addColorStop(0, 'rgba(20,26,60,.36)');
  shadow.addColorStop(1, 'rgba(20,26,60,0)');
  ctx.save();
  ctx.translate(900, 728);
  ctx.scale(1.3, 0.2);
  ctx.fillStyle = shadow;
  ctx.fillRect(-140, -140, 280, 280);
  ctx.restore();
  drawSnowman(ctx, { x: 905, y: 736, size: 300, outfit: outfitOf(outfit) ?? 'topi', palette: sky, lookX: -0.7, lookY: -0.1, wave: 0.9, scale: 1 });

  for (let i = 0; i < 150; i++) {
    const near = roll();
    ctx.globalAlpha = 0.25 + near * 0.6;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(roll() * WIDTH, roll() * HEIGHT, 1 + near * near * 4.4, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The words shrink until they fit beside the snowman.
  let size = 84, lines;
  do {
    size -= 4;
    ctx.font = `700 ${size}px "Baloo 2", system-ui, sans-serif`;
    lines = wrap(ctx, text, 620);
  } while (size > 30 && (lines.length * size * 1.08 > 330 || lines.some(l => ctx.measureText(l).width > 640)));
  ctx.fillStyle = look.ink;
  ctx.shadowColor = 'rgba(10,14,40,.45)';
  ctx.shadowBlur = 18;
  ctx.textBaseline = 'alphabetic';
  lines.forEach((line, i) => ctx.fillText(line, 88, 130 + size * 0.4 + i * size * 1.08));
  ctx.restore();

  ctx.fillStyle = '#8a8272';
  ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(name, WIDTH - FRAME, HEIGHT - 11);
  return canvas;
}

const toBlob = canvas => new Promise(resolve => canvas.toBlob(resolve, 'image/png'));

export default {
  name: 'postcard',
  title: 'Make a snowy postcard with your words',
  group: 'Make',
  icon: 'card',
  args: '[your words]',
  words: ['card', 'picture', 'image', 'greeting', 'new year card', 'christmas card', 'send a card', 'make a card'],
  async run(reply, { args, send, site, remember, weather }) {
    const [seen] = await Promise.all([view(), reply.think('Finding a stamp')]);
    const card = { text: args || 'Wish you were here. Bring a scarf.', sky: 'moon', outfit: weather.state.outfit === 'any' ? 'topi' : weather.state.outfit, name: site.name };
    await reply.say('Here is your postcard. Change the words, the sky or what he wears.');
    const canvas = el('canvas', { role: 'img', 'aria-label': 'A postcard with snowy mountains and a snowman' });
    const paint = () => draw(canvas, seen, card);
    const words = el('textarea', {
      class: 'card-words', rows: 2, maxLength: 160, value: card.text, 'aria-label': 'Words on the postcard',
      oninput: () => {
        card.text = words.value || ' ';
        remember(words.value);
        paint();
      },
    });
    const choice = (name, list) => el('div', { class: 'pills', role: 'radiogroup', 'aria-label': name }, list.map(([value, label]) => el('button', {
      type: 'button', role: 'radio', class: 'pill', 'aria-checked': String(card[name] === value),
      onclick: e => {
        card[name] = value;
        for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
        paint();
      },
    }, label)));
    const copyPicture = 'ClipboardItem' in window && el('button', {
      type: 'button', class: 'button', onclick: async () => {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(canvas) })]);
          toast('Copied. Paste it into a message.');
        } catch {
          toast('This browser did not allow copying. Save it instead.');
        }
      },
    }, icon('copy'), 'Copy');
    reply.show(el('div', { class: 'postcard' }, canvas, words,
      choice('sky', Object.entries(SKIES).map(([id, { name }]) => [id, name])),
      choice('outfit', outfits().map(o => [o.id, o.name])),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'button strong', onclick: async () => save('wander-postcard.png', await toBlob(canvas)) }, icon('save'), 'Save'),
        copyPicture)), 'A postcard');
    paint();
    // The first drawing may come before the fonts do.
    document.fonts?.load('700 40px "Baloo 2"').then(paint, () => {});
    reply.chips([['Draw him an outfit', '/outfit'], ['Play a round', '/toss']], send);
  },
};
