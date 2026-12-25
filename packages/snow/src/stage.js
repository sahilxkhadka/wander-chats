// The stage connects the world to a real page: it follows elements as they move, keeps the
// canvas sharp, runs the clock and passes on what the pointer does.

import { Ledge } from './ledge.js';
import { clamp, ease } from './math.js';
import { outfitOf, outfits } from './outfits/index.js';
import { Painter } from './painter.js';
import { standing } from './snowman.js';
import { World } from './world.js';

const DEFAULTS = {
  amount: 0.5, wind: 0.1, depth: 20, ground: 0, palette: 'auto', outfit: 'any', snowman: false, start: 0,
  flakes: 'front', play: true, zIndex: 40, targets: null, calm: undefined, random: Math.random, manual: false,
};

const listOf = what => {
  if (!what) return [];
  if (typeof what === 'string') return [...document.querySelectorAll(what)];
  if (typeof what[Symbol.iterator] === 'function') return [...what];
  return [what];
};

const LEAST = 3;              // ground that is not deeper than this is not shown

/** Is this the same outfit? One that was written out twice counts as the same. */
const same = (a, b) => a === b || Boolean(a?.id && a.id === b?.id);

/** How round the top corners are. A bare wrapper is as round as whatever fills it. */
const cornerOf = element => {
  const box = element.getBoundingClientRect();
  for (let e = element; e; e = e.firstElementChild) {
    const { left, top, width } = e.getBoundingClientRect();
    if (Math.abs(left - box.left) > 1 || Math.abs(top - box.top) > 1 || Math.abs(width - box.width) > 2) return 0;
    const round = getComputedStyle(e).borderTopLeftRadius;
    const corner = parseFloat(round) * (round.includes('%') ? width / 100 : 1);
    if (corner) return corner;
  }
  return 0;
};

/** Reads any CSS color, however it is written, as [red, green, blue, opacity]. */
const readColor = color => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  return ctx.getImageData(0, 0, 1, 1).data;
};

/** Is this a light page? Asked again now and then, because many pages have a switch for it. */
const pageIsLight = () => {
  for (const element of [document.body, document.documentElement]) {
    const [r, g, b, a] = readColor(getComputedStyle(element).backgroundColor);
    if (a > 127) return r * 0.3 + g * 0.59 + b * 0.11 > 140;
  }
  // Nobody painted the page, so it has the color the browser gives it.
  return !(/dark/.test(getComputedStyle(document.documentElement).colorScheme) && matchMedia('(prefers-color-scheme: dark)').matches);
};

/** The nearest box that scrolls its contents, if there is one. */
const scrollerOf = element => {
  for (let e = element.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
    if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowY)) return e;
  }
  return null;
};

export class Snow {
  /**
   * @param {import('../types/index.js').Target} target what snow should settle on
   * @param {import('../types/index.js').SnowOptions} [options]
   */
  constructor(target, options = {}) {
    this.options = { ...DEFAULTS, ...options };
    this.listeners = new Map();
    this.places = [];
    this.targets = [];
    this.timers = new Set();
    this.cleanups = [];
    this.pointer = null;
    this.watch = null;
    this.trail = [];
    this.running = false;
    this.destroyed = false;
    this.weather = null;

    const { random, flakes, zIndex } = this.options;
    this.world = new World({ random, emit: (type, detail) => this.emit(type, detail) });
    this.world.chooseOutfit = () => this.pickOutfit();
    this.palette = this.pickPalette();
    this.painter = new Painter({ palette: this.palette, random });

    this.front = this.makeCanvas(zIndex);
    this.back = flakes === 'behind' ? this.makeCanvas(-1) : null;

    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    this.isCalm = () => this.options.calm ?? quiet.matches;
    this.listen(quiet, 'change', () => this.wake());
    this.listen(window, 'resize', () => this.fit());
    this.listen(document, 'visibilitychange', () => (document.hidden ? this.rest() : this.wake()));
    this.listenToHands();

    this.fit();
    this.add(target);
    this.placeGround();
    if (this.options.targets) this.addTargets(this.options.targets);
    this.measure();
    // Where nothing may move, snow cannot build up while you watch. It lies there from the start.
    const start = this.options.start || (this.isCalm() && this.options.amount ? 45 : 0);
    if (start) this.snowFor(start);
    if (this.options.snowman) this.buildSnowman({ ready: true, ...(this.options.snowman === true ? {} : this.options.snowman) });
    this.wake();
  }

  // ---------------------------------------------------------------- setting up

  makeCanvas(zIndex) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'wander-snow';
    Object.assign(canvas.style, {
      position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: String(zIndex),
    });
    document.body.append(canvas);
    return canvas;
  }

  listen(on, type, run, options) {
    on.addEventListener(type, run, options);
    this.cleanups.push(() => on.removeEventListener(type, run, options));
  }

  fit() {
    const width = document.documentElement.clientWidth || innerWidth, height = innerHeight;
    const scale = clamp(devicePixelRatio || 1, 1, 2);
    this.world.width = width;
    this.world.height = height;
    this.painter.scale = scale;
    for (const canvas of [this.front, this.back]) {
      if (!canvas) continue;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
      if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
    }
    for (const place of this.places) if (place.element) place.corner = cornerOf(place.element);
    this.wake();
  }

  /**
   * Lets snow settle on more elements.
   * @param {import('../types/index.js').Target} target
   * @param {{ depth?: number }} [options]
   */
  add(target, { depth } = {}) {
    for (const element of listOf(target)) {
      if (this.places.some(p => p.element === element)) continue;
      const ledge = new Ledge({ depth: depth ?? this.options.depth, seed: this.places.length + 1 });
      const place = { element, ledge, corner: cornerOf(element), depth: ledge.depth, scroller: scrollerOf(element), known: false };
      this.places.push(place);
      this.world.ledges.push(ledge);
    }
    this.measure();
    this.wake();
    return this;
  }

  /** Stops snow from settling on an element. What lies there falls off. */
  remove(target) {
    for (const element of listOf(target)) {
      const at = this.places.findIndex(p => p.element === element);
      if (at < 0) continue;
      const [{ ledge }] = this.places.splice(at, 1);
      this.world.ledges.splice(this.world.ledges.indexOf(ledge), 1);
      this.wake();
    }
    return this;
  }

  /** Lets snow lie along the bottom edge of the window, as soon as someone asks for it. */
  placeGround() {
    if (!this.options.ground || this.places.some(p => !p.element)) return;
    const ledge = new Ledge({ depth: this.options.ground, seed: 3, ground: true });
    this.places.push({ element: null, ledge, corner: 0, depth: ledge.depth, scroller: null, known: false });
    this.world.ledges.push(ledge);
  }

  /** Marks elements that a thrown snowball can hit. Listen for `hit` to react. */
  addTargets(target) {
    for (const element of listOf(target)) if (!this.targets.includes(element)) this.targets.push(element);
    return this;
  }

  removeTargets(target) {
    const gone = listOf(target);
    this.targets = this.targets.filter(t => !gone.includes(t));
    return this;
  }

  /** Follows every element to where it is now. Balls ride along with the ledge they lie on. */
  measure() {
    const { world } = this;
    for (const place of this.places) {
      const { element, ledge, scroller } = place;
      const box = element?.getBoundingClientRect() ?? { left: 0, top: world.height, width: world.width, height: 0 };
      const visible = element
        ? element.isConnected && box.width > 24 && box.bottom > -40 && box.top < world.height + 40
        : ledge.depth > LEAST;
      if (visible && place.known) {
        const dx = box.left - ledge.x, dy = box.top - ledge.y;
        if (dx || dy) {
          for (const ball of world.balls) {
            if (ball.base || ball.ledge !== ledge || ball.held) continue;
            for (const b of world.towerOf(ball)) {
              b.x += dx;
              b.y += dy;
            }
          }
        }
      }
      ledge.active = visible;
      if (!visible) continue;
      place.known = true;
      ledge.x = box.left;
      ledge.y = box.top;
      ledge.corner = Math.min(place.corner, box.height / 2, box.width / 2);
      ledge.resize(box.width);
      ledge.window = null;
      if (scroller) {
        const view = scroller.getBoundingClientRect();
        ledge.window = { x: 0, y: view.top, width: world.width, height: view.height };
        if (box.top < view.top - 1 || box.top > view.bottom) ledge.active = box.top - ledge.depth < view.bottom && box.top > view.top;
      }
    }
  }

  // ---------------------------------------------------------------- the clock

  wake() {
    if (this.destroyed || this.paused || this.options.manual || this.running || document.hidden) return;
    this.running = true;
    let before = performance.now(), skipped = 0;
    const frame = now => {
      if (!this.running) return;
      this.request = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      // When nothing but a blinking snowman is left, a few frames a second are enough.
      skipped += dt;
      const lively = this.pointer || this.world.busy || (this.world.amount > 0 && !this.isCalm());
      if (!lively && skipped < 0.05) return;
      const spent = lively ? dt : Math.min(0.1, skipped);
      skipped = 0;
      this.tick(spent);
    };
    this.request = requestAnimationFrame(frame);
  }

  rest() {
    this.running = false;
    cancelAnimationFrame(this.request);
  }

  /** Moves time forward and draws. Runs by itself unless `manual` is set. */
  tick(dt) {
    const { world } = this;
    const calm = this.isCalm();
    this.measure();
    this.lookAround(dt);
    this.changeWeather(dt);
    if (calm) world.amount = 0;
    if (calm && world.flakes.length) world.flakes.length = 0;
    world.targets = this.pointer || world.balls.some(b => b.airborne > 0.05) ? this.targets.map(element => {
      const { left: x, top: y, width, height } = element.getBoundingClientRect();
      return { element, x, y, width, height };
    }) : [];
    world.step(dt);
    this.draw(dt);
  }

  pickPalette() {
    const { palette } = this.options;
    return palette === 'auto' || !palette ? (pageIsLight() ? 'day' : 'moon') : palette;
  }

  /** Once a second: has the page been switched between light and dark? */
  lookAround(dt) {
    this.looked = (this.looked ?? 0) + dt;
    if (this.looked < 1) return;
    this.looked = 0;
    this.usePalette();
  }

  usePalette() {
    const palette = this.pickPalette();
    if (palette === this.palette) return;
    this.palette = palette;
    this.painter.setPalette(palette);
  }

  /** Catches up at once with elements that you just moved, for example from an animation of your own. */
  follow() {
    if (this.destroyed || this.paused) return;
    this.measure();
    this.draw(0);
  }

  draw(dt) {
    const { world, painter, options } = this;
    const ctx = this.front.getContext('2d');
    const { scale } = painter;
    const clear = c => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.setTransform(scale, 0, 0, scale, 0, 0);
    };
    clear(ctx);
    if (this.back) {
      const behind = this.back.getContext('2d');
      clear(behind);
      painter.flakes(behind, world);
    } else if (options.flakes !== 'none') {
      painter.flakes(ctx, world);
    }
    if (this.watch) this.watch.moving = performance.now() - this.watch.at < 45000;
    painter.frame(ctx, world, dt, this.watch);
  }

  /** Lets snow pile up without showing it, for a page that opens with snow on the ground. */
  snowFor(seconds) {
    const { ledges } = this.world;
    const { random } = this.options;
    for (const ledge of ledges) {
      if (ledge.ground) {
        // The ground had a head start: snow has been falling there for days.
        ledge.fill();
        continue;
      }
      const goal = Math.min(ledge.depth * 0.9, seconds * 0.24) * ledge.width;
      for (let i = 0; i < 2600 && ledge.area < goal; i++) {
        ledge.add(random() * ledge.width, 16, 10);
        if (i % 12 === 0) ledge.settle(0.2);
      }
      for (let i = 0; i < 60; i++) ledge.settle(0.3);
    }
    return this;
  }

  // ---------------------------------------------------------------- hands

  /** Is the snow in front at this point? If a menu or a dialog covers it, that gets the press. */
  inFront({ x, y }) {
    this.front.style.pointerEvents = 'auto';
    const top = document.elementFromPoint(x, y);
    this.front.style.pointerEvents = 'none';
    return top === this.front;
  }

  listenToHands() {
    const place = e => ({ x: e.clientX, y: e.clientY });
    const reach = e => (e.pointerType === 'touch' ? 16 : 5);
    const mayPlay = e => this.options.play && !this.paused && e.isPrimary !== false && !(e.button > 0);
    const snowAt = (at, reach) => this.world.find(at.x, at.y, reach) && this.inFront(at);

    // Not a <style> element, because many sites do not allow those from scripts.
    const cursors = new CSSStyleSheet();
    cursors.replaceSync(`
      html[data-snow=over], html[data-snow=over] * { cursor: grab !important }
      html[data-snow=held], html[data-snow=held] * { cursor: grabbing !important; user-select: none !important; -webkit-user-select: none !important }
    `);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, cursors];
    this.cleanups.push(() => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(sheet => sheet !== cursors);
    });
    const show = state => {
      if (state) document.documentElement.dataset.snow = state;
      else delete document.documentElement.dataset.snow;
    };

    // A finger on the snow must not scroll the page. This has to be decided on touchstart.
    this.listen(window, 'touchstart', e => {
      if (this.options.play && !this.paused && e.touches.length === 1 && snowAt(place(e.touches[0]), 16)) e.preventDefault();
    }, { passive: false, capture: true });

    this.listen(window, 'pointerdown', e => {
      if (!mayPlay(e)) return;
      const at = place(e);
      const ball = snowAt(at, reach(e)) && this.world.grab(at.x, at.y, reach(e));
      if (!ball) return;
      e.preventDefault();
      e.stopPropagation();
      this.pointer = { id: e.pointerId, ball, from: at, at: performance.now(), far: 0 };
      this.trail = [{ ...at, t: performance.now() }];
      show('held');
      this.wake();
    }, { capture: true });

    // Browsers send these after pointerdown. Without this, text would be selected and focus lost.
    this.listen(window, 'mousedown', e => {
      if (!this.pointer) return;
      e.preventDefault();
      e.stopPropagation();
    }, { capture: true });

    this.listen(window, 'pointermove', e => {
      const at = place(e);
      const before = this.watch;
      this.watch = { ...at, at: performance.now(), moving: true };
      if (!this.pointer) {
        if (e.pointerType !== 'touch' && this.options.play && !this.paused) {
          const over = e.buttons === 0 && Boolean(snowAt(at, 4));
          // A hand that passes through the snow takes some of it along, without pressing anything.
          if (over && before) this.world.sweep(before, at, (this.watch.at - before.at) / 1000);
          show(over ? 'over' : '');
        }
        this.wake();
        return;
      }
      if (e.pointerId !== this.pointer.id) return;
      this.pointer.far = Math.max(this.pointer.far, Math.hypot(at.x - this.pointer.from.x, at.y - this.pointer.from.y));
      this.world.reach(at.x, at.y);
      const now = performance.now();
      this.trail.push({ ...at, t: now });
      while (this.trail.length > 2 && now - this.trail[0].t > 90) this.trail.shift();
    }, { capture: true, passive: true });

    const letGo = e => {
      if (!this.pointer || e.pointerId !== this.pointer.id) return;
      const { ball, far, at } = this.pointer;
      const now = performance.now();
      const [first] = this.trail, last = this.trail[this.trail.length - 1];
      const time = Math.max(0.016, (last.t - first.t) / 1000);
      const fresh = now - last.t < 70;
      const tapped = far < 5 && now - at < 320;
      this.pointer = null;
      this.world.release(fresh && !tapped ? (last.x - first.x) / time : 0, fresh && !tapped ? (last.y - first.y) / time : 0);
      show('');
      if (tapped) this.tapped(ball);
      this.swallowClick = now;
    };
    this.listen(window, 'pointerup', letGo, { capture: true });
    this.listen(window, 'pointercancel', letGo, { capture: true });
    // The click that ends a throw is not meant for whatever is under the ball.
    this.listen(window, 'click', e => {
      if (performance.now() - (this.swallowClick ?? -999) > 60) return;
      this.swallowClick = -999;
      e.preventDefault();
      e.stopPropagation();
    }, { capture: true });
  }

  /** A quick tap makes a snowman wave. A tap on his head also changes his clothes. */
  tapped(ball) {
    const tower = this.world.towerOf(ball);
    const top = tower[tower.length - 1];
    if (tower.length < 2) return;
    this.wave(top);
    if (ball === top) this.dress(top, this.nextOutfit(top.outfit));
    this.emit('tap', { x: ball.x, y: ball.y, outfit: top.outfit });
  }

  // ---------------------------------------------------------------- snowmen

  pickOutfit(wanted = this.options.outfit) {
    if (wanted === 'any' || wanted === undefined) {
      const all = outfits();
      return all[Math.floor(this.options.random() * all.length)];
    }
    return outfitOf(wanted);
  }

  nextOutfit(outfit) {
    const all = outfits();
    return all[(all.indexOf(outfit) + 1) % all.length];
  }

  dress(top, outfit) {
    if (top.outfit && top.outfit !== outfit && top.dressed > 0.5) this.painter.undress(top, { only: 'hat' });
    top.outfit = outfit;
    top.dressed = 0.3;
    top.squash = 0.12;
    this.wake();
  }

  wave(top) {
    const life = this.painter.liveOf(top, this.world, 0);
    life.waving = 1.5;
    life.bored = 0;
  }

  /**
   * Builds a snowman on one of the ledges. There is one at a time, so the last one makes way for him.
   * @param {import('../types/index.js').SnowmanOptions} [options]
   */
  buildSnowman({ at, size = 96, balls = 3, outfit, ready = false, on } = {}) {
    this.measure();
    const place = this.places.find(p => (on ? p.element === on : p.element && p.ledge.active && p.ledge.width > size * 0.6));
    if (!place) return this;
    const { ledge } = place;
    const { world } = this;
    for (const ball of world.snowmen.flat()) {
      if (ready) world.balls.splice(world.balls.indexOf(ball), 1);
      else world.crumble(ball, 90);
    }
    const wear = this.pickOutfit(outfit);
    const along = at === undefined ? this.roomiest(ledge, size) : clamp(at * ledge.width, size * 0.32, ledge.width - size * 0.32);
    const x = ledge.x + along;
    const parts = standing({ x, y: ledge.topAt(along), size, balls });
    if (ready) {
      let base = null;
      for (const part of parts) {
        const ball = world.addBall(part.x, part.y, part.r, { base, lean: part.lean, settleLean: part.lean, ledge, airborne: 0, turn: part.turn });
        if (base) base.rider = ball;
        base = ball;
      }
      Object.assign(base, { outfit: wear, dressed: 1 });
      this.wake();
      return this;
    }
    // Make room, then let the balls drop in one after the other.
    for (const ball of [...world.balls]) {
      if (!ball.held && !ball.base && Math.abs(ball.x - x) < ball.r + parts[0].r && ball.ledge === ledge) world.crumble(ball, 90);
    }
    let base = null;
    parts.forEach((part, i) => this.later(i * 0.42, () => {
      const under = base ?? { x: ledge.x + along, y: ledge.topAt(along), r: 0 };
      if (base && !world.balls.includes(base)) return;
      // It is put down, not thrown, so it does not hit any targets on its way.
      const ball = world.addBall(under.x, under.y - under.r - part.r - 90, part.r, { vy: 120, airborne: 0.2, placed: true });
      if (i === parts.length - 1) ball.outfit = wear;
      else ball.bare = true;
      base = ball;
    }));
    return this;
  }

  /** The spot on a ledge with the most room around it, away from heaps. The right side wins when there is room everywhere. */
  roomiest(ledge, size) {
    const edge = Math.min(size * 0.45, ledge.width / 2);
    const taken = this.world.balls.filter(b => b.ledge === ledge);
    let best = 0, most = -Infinity;
    for (let i = 0; i <= 14; i++) {
      const along = ledge.width - edge - (ledge.width - edge * 2) * (i / 14);
      const heap = Math.max(0, ledge.depthAt(along) - ledge.depth);
      const room = Math.min(size * 1.4, ...taken.map(b => Math.abs(b.x - ledge.x - along) - b.r)) - heap * 3;
      if (room > most + 1) [best, most] = [along, room];
    }
    return best;
  }

  /** Changes what the snowman wears, now and from now on. */
  wear(outfit) {
    this.options.outfit = outfit;
    for (const tower of this.world.snowmen) this.dress(tower[tower.length - 1], this.pickOutfit(outfit));
    return this;
  }

  /** Runs something after a number of seconds of snow time. */
  later(seconds, run) {
    this.timers.add({ left: seconds, run });
    this.wake();
  }

  // ---------------------------------------------------------------- weather

  changeWeather(dt) {
    const { world, options } = this;
    for (const timer of [...this.timers]) {
      timer.left -= dt;
      if (timer.left > 0) continue;
      this.timers.delete(timer);
      timer.run();
    }
    const storm = this.weather;
    let amount = options.amount, wind = options.wind, deeper = 1;
    if (storm) {
      storm.left -= dt;
      const strength = clamp(Math.min((storm.long - storm.left) / 1.2, storm.left / 1.5));
      amount += (3 - amount) * strength;
      const way = options.wind < 0 ? -1 : 1;
      wind += (way * (0.7 + 0.3 * Math.sin(world.time * 1.3)) - wind) * strength * storm.force;
      deeper = 1 + 0.5 * strength;
      if (storm.left <= 0) {
        this.weather = null;
        this.emit('calm', {});
      }
    }
    if (world.thaw > 0) amount = 0;
    world.amount = amount;
    world.wind = wind;
    for (const place of this.places) {
      if (!place.element) {
        // The ground takes a moment to get used to a new depth.
        const depth = Math.max(LEAST, ease(place.depth, options.ground, 6, dt));
        place.ledge.scale(depth / place.depth);
        place.depth = depth;
      }
      place.ledge.depth = place.depth * deeper;
    }
  }

  /** Blows up a snowstorm for a while. */
  storm(seconds = 8, force = 1) {
    this.weather = { left: seconds, long: seconds, force };
    this.emit('storm', { seconds });
    this.wake();
    return this;
  }

  /** Melts all the snow, snowmen included. It starts snowing again afterwards. */
  melt(seconds = 5) {
    this.weather = null;
    this.world.thaw = seconds;
    this.emit('melt', { seconds });
    this.wake();
    return this;
  }

  /** Shakes the page like a snow globe. */
  shake(force = 1) {
    this.world.shake(force);
    this.emit('shake', { force });
    this.wake();
    return this;
  }

  /** Throws up a little powder, for example where someone is typing. */
  nudge(x, y, strength = 1) {
    for (const { ledge } of this.places) {
      if (!ledge.active || x < ledge.x || x > ledge.x + ledge.width || Math.abs(y - ledge.y) > 160) continue;
      const along = x - ledge.x;
      const top = ledge.topAt(along);
      this.world.puff(x, top - 1, ledge.take(along - 7, along + 7, 0.1 * strength, 1), { speed: 34 * strength, up: 1.3, grains: 2 });
    }
    this.watch = { x, y, at: performance.now(), moving: true };
    this.wake();
    return this;
  }

  /** Throws a snowball from one point towards another. */
  toss(from, to, size = 9) {
    const { world } = this;
    const time = clamp(Math.hypot(to.x - from.x, to.y - from.y) / 900, 0.25, 0.8);
    const ball = world.addBall(from.x, from.y, size, { airborne: 0.2 });
    ball.vx = (to.x - from.x) / time;
    ball.vy = (to.y - from.y) / time - 0.5 * 1700 * time;
    this.wake();
    return this;
  }

  // ---------------------------------------------------------------- everything else

  /** Changes options while it snows, for example `set({ amount: 1, wind: -0.4 })`. */
  set(options) {
    const before = this.options;
    this.options = { ...before, ...options };
    this.usePalette();
    if (options.depth !== undefined) for (const place of this.places) if (place.element) place.depth = options.depth;
    this.placeGround();
    if (options.outfit !== undefined && !same(options.outfit, before.outfit)) this.wear(options.outfit);
    this.wake();
    return this;
  }

  /** Takes all snow and every snowman away at once. */
  clear() {
    const { world } = this;
    world.balls.length = world.slumps.length = world.powder.length = world.flakes.length = 0;
    for (const ledge of world.ledges) ledge.posts.fill(0);
    this.painter.lost = [];
    this.wake();
    return this;
  }

  pause() {
    this.paused = true;
    this.rest();
    return this;
  }

  resume() {
    this.paused = false;
    this.wake();
    return this;
  }

  /** What is on the page right now. */
  get stats() {
    const { world } = this;
    return {
      balls: world.balls.length,
      snowmen: world.snowmen.length,
      flakes: world.flakes.length,
      snow: Math.round(world.ledges.reduce((sum, l) => sum + l.area, 0)),
    };
  }

  /**
   * Listens for `snowman`, `collapse`, `scoop`, `throw`, `hit`, `burst`, `topple`, `land`, `tap`, `storm`, `calm`,
   * `melt` or `shake`.
   * @returns {() => void} call it to stop listening
   */
  on(type, run) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(run);
    return () => this.listeners.get(type).delete(run);
  }

  emit(type, detail) {
    if (type === 'burst' && detail.outfit) this.painter.undress({ x: detail.x, y: detail.y, r: detail.size, outfit: detail.outfit });
    if (type === 'collapse') this.painter.scatter(this.world.slumps[this.world.slumps.length - 1]);
    for (const run of this.listeners.get(type) ?? []) run(detail);
  }

  /** Takes the snow off the page and lets go of everything. */
  destroy() {
    if (this.destroyed) return;
    this.rest();
    this.destroyed = true;
    this.cleanups.forEach(run => run());
    this.front.remove();
    this.back?.remove();
    delete document.documentElement.dataset.snow;
    this.listeners.clear();
  }
}

