// The game behind /toss: kites cross the page, and you bring them down with snowballs.
// Nepal flies kites for Dashain, and "changa chait!" is what you shout when one is cut loose.

import { calm, el, store } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';
const KINDS = [
  { size: 58, points: 10, speed: 1, colors: ['#c9384a', '#f4e3c8'] },
  { size: 46, points: 20, speed: 1.35, colors: ['#2f7d8b', '#f4c25a'] },
  { size: 36, points: 30, speed: 1.8, colors: ['#7a4fa3', '#f2b5c4'] },
  { size: 34, points: 50, speed: 2.3, colors: ['#ff5c82', '#fff3d6'], rare: true },
];
const random = (from, to) => from + Math.random() * (to - from);

const svg = (tag, attributes) => {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
};

export class Kites {
  /**
   * @param {{ weather: import('./weather.js').Weather, floor: () => DOMRect, seconds?: number, onEnd: (result: { points: number, kites: number, thrown: number }) => void }} options
   *   `floor` is the box the snowballs come from
   */
  constructor({ weather, floor, seconds = 30, onEnd }) {
    Object.assign(this, { weather, floor, seconds, onEnd });
    this.left = seconds;
    this.points = 0;
    this.down = 0;
    this.thrown = 0;
    this.kites = [];
    this.lastThrow = 0;

    this.score = el('b', {}, '0');
    this.clock = el('i', {});
    this.strings = svg('svg', { 'aria-hidden': 'true' });
    this.sky = el('div', { class: 'kites', role: 'application', 'aria-label': 'Snowball game. Press on a kite to throw a snowball at it.' },
      this.strings,
      el('div', { class: 'kites-top' }, el('span', {}, this.score, ' points'), el('div', { class: 'kites-clock' }, this.clock),
        el('button', { type: 'button', class: 'button', onclick: () => this.end() }, 'Stop')));
    this.sky.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      this.throwAt(e.clientX, e.clientY);
    });
    this.escape = e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      this.end();
    };
    document.body.append(this.sky);
    document.addEventListener('keydown', this.escape, true);
    this.stopListening = weather.watch((type, detail) => type === 'hit' && this.hit(detail));
    this.before = performance.now();
    this.frame = requestAnimationFrame(now => this.tick(now));
    for (let i = 0; i < 4; i++) this.launch(i / 4);
  }

  /** Snowballs come from the message box, or from a snowman when there is one nearby. */
  throwAt(x, y) {
    const now = performance.now();
    if (now - this.lastThrow < 170) return;
    this.lastThrow = now;
    this.thrown++;
    const box = this.floor();
    const snow = this.weather.here;
    const from = Math.min(box.right - 40, Math.max(box.left + 40, x + (box.left + box.width / 2 - x) * 0.35));
    snow.toss({ x: from, y: box.top - 34 }, { x, y }, 9);
  }

  launch(ahead = 0) {
    const kind = Math.random() < 0.12 ? KINDS[3] : KINDS[Math.floor(Math.random() * 3)];
    const small = innerWidth < 600 ? 0.86 : 1;
    const way = Math.random() < 0.5 ? 1 : -1;
    const [cloth, trim] = kind.colors;
    const { size } = kind;
    const face = svg('svg', { viewBox: '-50 -50 100 100', width: size * small, height: size * small, 'aria-hidden': 'true' });
    face.append(
      svg('path', { d: 'M0-46 40 0 0 46-40 0z', fill: cloth }),
      svg('path', { d: 'M0-46 40 0 0 0z', fill: '#fff', opacity: 0.16 }),
      svg('path', { d: 'M0-20 17 0 0 20-17 0z', fill: trim }),
      svg('path', { d: 'M0-46V46M-40 0Q0-34 40 0', fill: 'none', stroke: '#0006', 'stroke-width': 3 }),
      svg('path', { d: 'M0 34 9 50H-9z', fill: trim }),
    );
    const node = el('div', { class: 'kite' }, face);
    const string = svg('path', { class: 'string' });
    const tail = svg('path', { class: 'tail', stroke: trim });
    this.strings.append(string, tail);
    this.sky.append(node);
    const kite = {
      kind, node, string, tail, way, size: size * small, age: 0, swing: random(0, 9), sweep: random(18, 46), falling: 0, spin: 0,
      x: way > 0 ? -60 + ahead * innerWidth * 0.8 : innerWidth + 60 - ahead * innerWidth * 0.8,
      height: random(0.14, 0.8), vy: 0, trail: [],
    };
    this.kites.push(kite);
    this.weather.here.addTargets(node);
  }

  tick(now) {
    this.frame = requestAnimationFrame(next => this.tick(next));
    const dt = Math.min(0.05, (now - this.before) / 1000);
    this.before = now;
    if (document.hidden) return;
    this.left -= dt;
    this.clock.style.transform = `scaleX(${Math.max(0, this.left / this.seconds)})`;
    if (this.left <= 0) {
      this.end();
      return;
    }
    const top = 78, bottom = this.floor().top - 120;
    const room = Math.max(60, bottom - top);
    for (const kite of [...this.kites]) this.fly(kite, dt, top, room);
    while (this.kites.filter(k => !k.falling).length < (innerWidth < 600 ? 3 : 4)) this.launch();
  }

  fly(kite, dt, top, room) {
    const { kind, node, trail, way } = kite;
    kite.age += dt;
    const before = { x: kite.x, y: kite.y ?? 0 };
    if (kite.falling) {
      kite.falling += dt;
      kite.vy += 520 * dt;
      kite.x += (kite.drift += Math.sin(kite.falling * 9) * 14) * dt;
      kite.y += kite.vy * 0.5 * dt;
      kite.spin += dt * 260 * way;
    } else {
      const hurry = 1 + (1 - this.left / this.seconds) * 0.6;
      kite.x += way * 62 * kind.speed * hurry * dt * (1 + 0.35 * Math.sin(kite.age * 1.7 + kite.swing));
      kite.y = top + room * kite.height + Math.sin(kite.age * 1.25 * kind.speed + kite.swing) * kite.sweep;
      kite.spin = Math.max(-34, Math.min(34, (kite.x - before.x) / dt * 0.13 + (kite.y - before.y) / dt * 0.1 * way));
    }
    node.style.transform = `translate(${kite.x - kite.size / 2}px, ${kite.y - kite.size / 2}px) rotate(${kite.spin}deg)`;

    // The tail follows where the kite has been.
    const foot = { x: kite.x - Math.sin(kite.spin * 0.01745) * kite.size * 0.46, y: kite.y + Math.cos(kite.spin * 0.01745) * kite.size * 0.46 };
    trail.unshift(foot);
    trail.length = Math.min(trail.length, 22);
    let line = `M${foot.x.toFixed(1)} ${foot.y.toFixed(1)}`;
    for (let i = 3; i < trail.length; i += 3) line += ` ${(trail[i].x + Math.sin(kite.age * 7 - i) * i * 0.18).toFixed(1)} ${(trail[i].y + i * 1.9).toFixed(1)}`;
    kite.tail.setAttribute('d', line);
    const box = this.floor();
    const ground = { x: box.left + box.width * (way > 0 ? 0.2 : 0.8), y: box.top };
    if (kite.falling) {
      kite.string.style.opacity = Math.max(0, 0.35 - kite.falling);
    } else {
      kite.string.setAttribute('d', `M${kite.x.toFixed(1)} ${kite.y.toFixed(1)}Q${((kite.x + ground.x) / 2 - 30 * way).toFixed(1)} ${(ground.y * 0.8).toFixed(1)} ${ground.x.toFixed(1)} ${ground.y}`);
    }
    if (kite.x < -90 || kite.x > innerWidth + 90 || kite.y > innerHeight + 60 || kite.falling > 1.6) this.drop(kite);
    else if (kite.falling > 0.9) node.style.opacity = kite.tail.style.opacity = String(Math.max(0, 1 - (kite.falling - 0.9) / 0.6));
  }

  hit({ element, x, y }) {
    const kite = this.kites.find(k => k.node === element);
    if (!kite || kite.falling) return;
    Object.assign(kite, { falling: 0.01, vy: -90, drift: kite.way * 30 });
    this.weather.here.removeTargets(element);
    this.points += kite.kind.points;
    this.down++;
    this.score.textContent = String(this.points);
    const shout = el('span', { class: 'shout', style: { left: `${x}px`, top: `${y}px` } }, kite.kind.rare ? 'Changa chait! +50' : `+${kite.kind.points}`);
    this.sky.append(shout);
    setTimeout(() => shout.remove(), 900);
  }

  drop(kite) {
    this.weather.snow?.removeTargets(kite.node);
    kite.node.remove();
    kite.string.remove();
    kite.tail.remove();
    this.kites.splice(this.kites.indexOf(kite), 1);
  }

  end() {
    if (this.over) return;
    this.over = true;
    cancelAnimationFrame(this.frame);
    document.removeEventListener('keydown', this.escape, true);
    this.stopListening();
    for (const kite of [...this.kites]) this.weather.snow?.removeTargets(kite.node);
    this.sky.classList.add('gone');
    setTimeout(() => this.sky.remove(), calm() ? 0 : 400);
    const best = store.get('best', 0);
    if (this.points > best) store.set('best', this.points);
    this.onEnd({ points: this.points, kites: this.down, thrown: this.thrown, best, record: this.points > best });
  }
}
