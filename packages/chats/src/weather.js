// The snow on this page, and the panel that controls it.

import { drawSnowman, outfits, snow } from 'wander-snow';
import { $, calm, el, store } from './dom.js';
import { icon } from './icons.js';
import { backdrop, SKIES } from './scene.js';

const LOOKS = [['moon', 'Moon'], ['dawn', 'Dawn'], ['aurora', 'Aurora']];

export class Weather {
  constructor() {
    this.state = { on: true, amount: 0.5, wind: 0.1, palette: 'moon', outfit: 'any', ...store.get('weather', {}) };
    this.snow = null;
    this.places = [];
    this.ground = 0;
    this.watchers = new Set();
  }

  /** Opens the page with some snow on the ground, enough to roll a first ball. The snowman is up to you. */
  begin() {
    this.paintButton();
    this.paintSky();
    if (this.state.on) this.start(48);
  }

  start(start = 0) {
    if (this.snow) return this.snow;
    const { amount, wind, palette, outfit } = this.state;
    this.snow = snow('#composer', { amount, wind, palette, outfit, start, flakes: 'behind', zIndex: 3, depth: innerWidth < 600 ? 16 : 20, ground: this.ground, targets: '#hello' });
    for (const [element, depth] of this.places) this.snow.add(element, { depth });
    if (start) this.snow.snowFor(start);
    for (const type of ['snowman', 'collapse', 'hit', 'burst', 'topple', 'tap', 'calm']) {
      this.snow.on(type, detail => this.watchers.forEach(watch => watch(type, detail)));
    }
    return this.snow;
  }

  /** The running snow. Commands use this, so that it starts again when someone had turned it off. */
  get here() {
    if (!this.snow) this.turn(true);
    return this.snow;
  }

  /** Builds a snowman where there is room for one. */
  build(options) {
    this.here.buildSnowman({ size: innerWidth < 600 ? 62 : 82, ...options });
  }

  turn(on) {
    this.set({ on });
    if (on) {
      this.start();
    } else {
      this.snow?.destroy();
      this.snow = null;
    }
    this.paintButton();
  }

  set(change) {
    Object.assign(this.state, change);
    store.set('weather', this.state);
    if (change.palette) this.paintSky();
    const { on, ...options } = change;
    if (Object.keys(options).length) this.snow?.set(options);
  }

  /** Says which elements snow should lie on, next to the composer: `[element, depth]` pairs. */
  settleOn(places) {
    const before = this.places.map(([element]) => element), now = places.map(([element]) => element);
    this.places = places;
    if (!this.snow) return;
    this.snow.remove(before.filter(e => !now.includes(e)));
    for (const [element, depth] of places) if (!before.includes(element)) this.snow.add(element, { depth });
  }

  /** Lets snow lie along the bottom of the window too, as deep as this much free room allows. */
  groundIn(room) {
    // The hills are highest at the sides, where the page has nothing.
    this.ground = Math.max(0, Math.min(110, (room - 16) / 0.7));
    this.snow?.set({ ground: this.ground });
  }

  /** Calls you with everything that happens in the snow. Returns a way to stop. */
  watch(run) {
    this.watchers.add(run);
    return () => this.watchers.delete(run);
  }

  /** The light on the snow is the light on the whole page. */
  paintSky() {
    const { palette } = this.state;
    const sky = SKIES[palette] ? palette : 'moon';
    document.documentElement.dataset.sky = sky;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--high');
    backdrop($('peaks'), sky);
  }

  // ---------------------------------------------------------------- the panel

  paintButton() {
    const button = $('snow-button');
    button.replaceChildren(icon(this.state.on ? 'flake' : 'noflake'));
    button.classList.toggle('off', !this.state.on);
  }

  panel(send) {
    const { state } = this;
    const slider = (label, key, min, max, words) => {
      const value = el('output', {}, words(state[key]));
      const input = el('input', {
        type: 'range', min, max, step: 0.05, value: state[key], 'aria-label': label,
        oninput: () => {
          this.set({ [key]: Number(input.value) });
          value.textContent = words(state[key]);
        },
      });
      return el('label', { class: 'slider' }, el('span', {}, label, value), input);
    };
    const quick = (name, label, run) => el('button', { type: 'button', class: 'tile', onclick: run }, icon(name), label);
    const body = el('div', { class: 'panel-body' });
    const power = el('button', {
      type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(state.on), 'aria-label': 'Snow',
      onclick: () => {
        this.turn(!state.on);
        power.setAttribute('aria-checked', String(state.on));
        body.inert = !state.on;
      },
    }, el('i'));
    body.inert = !state.on;
    body.append(
      slider('Snowfall', 'amount', 0, 1, v => (v < 0.05 ? 'none' : v < 0.35 ? 'light' : v < 0.7 ? 'steady' : 'heavy')),
      slider('Wind', 'wind', -1, 1, v => (Math.abs(v) < 0.08 ? 'still' : v < 0 ? 'from the right' : 'from the left')),
      el('div', { class: 'lights', role: 'radiogroup', 'aria-label': 'Sky' }, LOOKS.map(([id, name]) => el('button', {
        type: 'button', role: 'radio', 'aria-checked': String(state.palette === id),
        onclick: e => {
          this.set({ palette: id });
          for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
        },
      }, el('i', { style: { background: `linear-gradient(${SKIES[id].top}, ${SKIES[id].low})` } }), name))),
      el('div', { class: 'tiles' },
        quick('snowman', 'Snowman', () => this.build()),
        quick('wind', 'Storm', () => this.here.storm(8)),
        quick('globeShake', 'Shake', () => this.here.shake()),
        quick('drop', 'Melt', () => this.here.melt())),
      el('div', { class: 'wear' }, outfits().slice(0, 12).map(outfit => el('button', {
        type: 'button', title: outfit.name, 'aria-label': `Wear: ${outfit.name}`,
        onclick: () => {
          this.set({ outfit: outfit.id });
          if (!this.here.stats.snowmen) this.build();
        },
      }, portrait(outfit, 40)))),
    );
    return el('div', { class: 'panel' },
      el('div', { class: 'panel-head' }, el('strong', {}, 'Snow'), el('span', {}, calm() ? 'Still, because your device asks for less motion' : 'Press and drag it to roll a ball'), power),
      body,
      el('button', { type: 'button', class: 'panel-more', onclick: () => send('/snow') }, icon('code'), 'Put this snow on your site'));
  }
}

/** A small picture of someone wearing an outfit. */
export function portrait(outfit, size, { full = false, ...life } = {}) {
  const scale = Math.min(3, (devicePixelRatio || 1) * 1.25);
  const canvas = el('canvas', { width: size * scale, height: size * scale, 'aria-hidden': 'true', style: { width: `${size}px`, height: `${size}px` } });
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  if (full) drawSnowman(ctx, { x: size / 2, y: size * 0.96, size: size * 0.76, outfit, scale, lookX: 0.6, ...life });
  else drawSnowman(ctx, { x: size / 2, y: size * 1.62, size: size * 1.36, balls: 2, outfit, scale, lookX: 0.6, ...life });
  return canvas;
}
