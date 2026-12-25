import type { Snow } from './index.js';

/**
 * `<wander-snow for="#composer" amount="0.6" outfit="topi"></wander-snow>`
 *
 * Attributes: `for`, `amount`, `wind`, `depth`, `ground`, `start`, `palette`, `outfit`, `flakes`, `snowman`, `play="off"` and `paused`.
 * Without `for`, snow settles on whatever is inside the element.
 *
 * Events: `snowman`, `collapse`, `throw`, `hit`, `burst` and `tap`, with the details in `event.detail`.
 */
export class WanderSnowElement extends HTMLElement {
  /** The running snow, to call `storm()`, `melt()` and friends on. */
  snow: Snow | null;
}

declare global {
  interface HTMLElementTagNameMap {
    'wander-snow': WanderSnowElement;
  }
}
