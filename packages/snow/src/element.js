// <wander-snow for="#composer, .card" amount="0.6" outfit="topi"></wander-snow>
//
// Without `for`, snow settles on whatever is inside the element.

import { snow } from './index.js';

const NUMBERS = ['amount', 'wind', 'depth', 'ground', 'start'];
const WORDS = ['palette', 'outfit', 'flakes'];

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

export class WanderSnowElement extends Base {
  static observedAttributes = [...NUMBERS, ...WORDS, 'play', 'paused', 'for'];

  /** The running snow, to call `storm()`, `melt()` and friends on. */
  snow = null;

  connectedCallback() {
    this.style.display ||= 'contents';
    // Wait for the children, which the browser may not have read yet.
    queueMicrotask(() => this.isConnected && !this.snow && this.start());
  }

  disconnectedCallback() {
    this.snow?.destroy();
    this.snow = null;
  }

  attributeChangedCallback(name) {
    if (!this.snow) return;
    if (name === 'for') {
      this.disconnectedCallback();
      this.start();
    } else if (name === 'paused') {
      this.snow[this.hasAttribute('paused') ? 'pause' : 'resume']();
    } else {
      this.snow.set(this.read());
    }
  }

  read() {
    const options = {};
    for (const name of NUMBERS) if (this.hasAttribute(name)) options[name] = Number(this.getAttribute(name)) || 0;
    for (const name of WORDS) if (this.hasAttribute(name)) options[name] = this.getAttribute(name);
    options.play = this.getAttribute('play') !== 'off';
    return options;
  }

  start() {
    const target = this.getAttribute('for') ?? (this.children.length ? this.children : this.parentElement);
    this.snow = snow(target, { ...this.read(), snowman: this.hasAttribute('snowman') });
    if (this.hasAttribute('paused')) this.snow.pause();
    for (const type of ['snowman', 'collapse', 'throw', 'hit', 'burst', 'tap']) {
      this.snow.on(type, detail => this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true })));
    }
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('wander-snow')) {
  customElements.define('wander-snow', WanderSnowElement);
}
