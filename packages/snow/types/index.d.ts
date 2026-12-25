// These definitions are written by hand and are the reference for the whole package.
// packages/snow/test/types.tsx checks them, and package.test.js compares them with the code.

/** A selector, an element, or a list of elements. */
export type Target = string | Element | Iterable<Element> | null;

/** One layer of a drawing: an SVG path with a fill, a stroke, or both. */
export interface Layer {
  /** The path, as in SVG. */
  d: string;
  /** A color. */
  fill?: string;
  /** A color. */
  stroke?: string;
  /** How wide the stroke is. */
  width?: number;
  /** 0 to 1. */
  opacity?: number;
  /** Another path that this layer is cut off by. */
  inside?: string;
}

/** Layers from back to front. A function gets the canvas to itself, for what a path cannot do. */
export type Drawing = (Layer | ((ctx: CanvasRenderingContext2D) => void))[];

/** Clothes for a snowman. His head is a circle with a radius of 100 around 0,0, and y points down. */
export interface Outfit {
  /** Small letters, digits and dashes. */
  id: string;
  /** What people see in a wardrobe. */
  name: string;
  /** The place or thing it comes from. */
  from?: string;
  /** The GitHub name of whoever drew it. */
  by?: string;
  /** One sentence. */
  about?: string;
  /** Drawn over the head. */
  hat?: Drawing;
  /** Drawn around the neck, under the scarf. */
  neck?: Drawing;
  /** Drawn on the ball below the head, in units where that ball has a radius of 100. */
  chest?: Drawing;
  scarf?: { colors: string[]; pattern?: 'plain' | 'stripes' | 'blocks' | 'diamonds' };
  /** A color such as `#b5283c`. Without it he has twigs for hands. */
  mittens?: string;
}

/**
 * A named palette, or your own list of colors: the shade, then the snow. With three, the first one is an outline.
 * `'moon'` is plain white snow. `'day'` is the same with an outline, for light pages. `'auto'` looks at the page
 * and picks one of these two.
 */
export type Palette = 'auto' | 'moon' | 'dawn' | 'aurora' | 'day' | (string & {}) | string[];

/** Settings that can change while it snows, with `snow.set()`. */
export interface LiveOptions {
  /** How hard it snows, 0 to 1. Default 0.5. */
  amount?: number;
  /** -1 (to the left) to 1 (to the right). Default 0.1. */
  wind?: number;
  /** How deep the snow gets, in pixels. Default 20. */
  depth?: number;
  /** How deep it gets along the bottom edge of the window, in pixels. Default 0, which means there is none. */
  ground?: number;
  /** Default `'auto'`. */
  palette?: Palette;
  /** What a snowman wears: an id, an outfit, or `'any'` for a different one each time. Default `'any'`. */
  outfit?: string | Outfit;
  /** Whether people can pick snow up. Default true. */
  play?: boolean;
}

export interface SnowOptions extends LiveOptions {
  /** Start with a snowman already standing there. */
  snowman?: boolean | SnowmanOptions;
  /** Seconds of snow that have already fallen. Default 0. */
  start?: number;
  /** Whether flakes fall in front of the page, behind it, or not at all. Default `'front'`. */
  flakes?: 'front' | 'behind' | 'none';
  /** Where the snow sits above the page. Default 40. */
  zIndex?: number;
  /** Things that a thrown snowball can hit. */
  targets?: Target;
  /** Still snow only. By default this follows the visitor's reduced motion setting. */
  calm?: boolean;
  /** A source of random numbers, for scenes that must repeat. Default `Math.random`. */
  random?: () => number;
  /** Do not run by itself. Call `tick(seconds)` instead. */
  manual?: boolean;
}

export interface SnowmanOptions {
  /** Where along the ledge, 0 (left) to 1 (right). By default he picks the emptiest spot. */
  at?: number;
  /** Height in pixels. Default 96. */
  size?: number;
  /** Default 3. */
  balls?: 2 | 3;
  outfit?: string | Outfit;
  /** Have him stand there at once, instead of building him ball by ball. */
  ready?: boolean;
  /** The element to stand on. By default the first one that is on screen. */
  on?: Element;
}

export interface Point {
  x: number;
  y: number;
}

/** What each event passes along. Positions are in pixels from the top left of the window. */
export interface SnowEvents {
  /** A ball was set on top of another one, and that makes a snowman. */
  snowman: Point & { balls: number; outfit: Outfit | null };
  /**
   * The whole snowman came down: he had one ball too many, or he was `replaced` by a new one. `balls` is how many there
   * were, `outfit` what the top one wore.
   */
  collapse: Point & { balls: number; outfit: Outfit | null; replaced: boolean };
  /** Someone scooped up snow. */
  scoop: Point & { size: number };
  /** Someone let go of a ball with some speed. */
  throw: Point & { vx: number; vy: number };
  /** A thrown ball hit one of the targets. */
  hit: Point & { element: Element; speed: number; size: number };
  /** A ball broke. `outfit` is set when it was a head. */
  burst: Point & { size: number; outfit: Outfit | null };
  /** A ball fell off the one below. */
  topple: Point;
  /** A ball landed on snow. */
  land: Point & { speed: number; size: number };
  /** Someone tapped a snowman. */
  tap: Point & { outfit: Outfit | null };
  storm: { seconds: number };
  /** A storm is over. */
  calm: Record<string, never>;
  melt: { seconds: number };
  shake: { force: number };
}

/** Snow that is falling. Every method that has nothing to tell returns the snow itself, so calls can be chained. */
export class Snow {
  constructor(target: Target, options?: SnowOptions);

  /** Lets snow settle on more elements. */
  add(target: Target, options?: { depth?: number }): this;
  /** Stops snow from settling on an element. What lies there falls off. */
  remove(target: Target): this;
  /** Marks elements that a thrown snowball can hit. Listen for `hit` to react. */
  addTargets(target: Target): this;
  removeTargets(target: Target): this;

  /** Builds a snowman. */
  buildSnowman(options?: SnowmanOptions): this;
  /** Changes what the snowman wears, now and from now on. */
  wear(outfit: string | Outfit): this;
  /** Throws a snowball from one point to another. */
  toss(from: Point, to: Point, size?: number): this;
  /** Throws up a little powder, for example where someone is typing. */
  nudge(x: number, y: number, strength?: number): this;

  /** Blows up a snowstorm for a while. Default 8 seconds. `force` is how hard the wind blows, 0 to 1. */
  storm(seconds?: number, force?: number): this;
  /** Shakes the page like a snow globe. */
  shake(force?: number): this;
  /** Melts everything, snowmen included. It starts snowing again afterwards. Default 5 seconds. */
  melt(seconds?: number): this;
  /** Takes all the snow away at once. */
  clear(): this;
  /** Piles up this many seconds of snow at once. */
  snowFor(seconds: number): this;

  /** Changes settings while it snows. */
  set(options: LiveOptions): this;
  pause(): this;
  resume(): this;
  /** Catches up at once with elements that you just moved, for example from an animation of your own. */
  follow(): void;
  /** Moves time forward and draws. Only needed with `manual`. */
  tick(seconds: number): void;

  /** Listens for something to happen. Returns a function that stops listening. */
  on<Name extends keyof SnowEvents>(type: Name, run: (detail: SnowEvents[Name]) => void): () => void;
  /** What is on the page right now. `snow` is how much lies there, in square pixels. */
  readonly stats: { balls: number; snowmen: number; flakes: number; snow: number };
  /** Takes the snow off the page and lets go of everything. */
  destroy(): void;
}

/**
 * Lets it snow. Snow settles on the elements you name.
 *
 * On a server there is no page to snow on, so there this returns `null`.
 */
export function snow(target: Target, options?: SnowOptions): Snow;

export interface SnowmanPicture {
  /** The middle of the snowman. */
  x?: number;
  /** The ground under him. */
  y?: number;
  /** His height in pixels, without the hat. Default 100. */
  size?: number;
  balls?: 2 | 3;
  /** Default `'topi'`. */
  outfit?: string | Outfit;
  /** Default `'moon'`. */
  palette?: Palette;
  /** Where he looks, -1 to 1. */
  lookX?: number;
  lookY?: number;
  /** How far one arm is up, 0 to 1. */
  wave?: number;
  mood?: 'glad' | 'oh' | 'asleep';
  /** Canvas pixels per unit, for sharp pictures. Default 1. */
  scale?: number;
}

/** Draws one snowman on a canvas of your own, for a picture, an icon or a wardrobe. */
export function drawSnowman(ctx: CanvasRenderingContext2D, options?: SnowmanPicture): void;

/** Checks an outfit and adds it to the wardrobe, so that it can be worn by its id. Throws a `TypeError` that says what is wrong. */
export function defineOutfit(outfit: Outfit): Outfit;
/** Every outfit in the wardrobe. */
export function outfits(): Outfit[];
/** Finds an outfit by its id. */
export function outfitOf(wanted: string | Outfit | null | undefined): Outfit | null;

/** The named palettes. Add your own with `palettes.name = ['#…', '#…']`. */
export const palettes: Record<string, string[]>;
