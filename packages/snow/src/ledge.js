// A ledge is the top edge of something that snow can lie on, or the ground: the bottom edge of the window.
//
// The snow on it is a row of posts, four pixels apart. Each post knows how deep the
// snow is at that spot. Everything else (drifts, slopes, trails behind a rolling ball)
// comes from adding to those posts, taking from them, and letting steep parts slide.

import { clamp, hills, lerp } from './math.js';

export const GAP = 4;

const STEEPEST = 1.3;    // the steepest slope that holds: fresh snow is sticky, so it can stand quite upright
const SLIDE = 0.24;      // the share of a slope that slides on each pass
const BITE = 22;         // from a heap, only this much of the top comes off at once

export class Ledge {
  /**
   * @param {{ x?: number, y?: number, width?: number, corner?: number, depth?: number, seed?: number, ground?: boolean }} [shape]
   *   the ground has no ends that snow could fall over, and it is hilly
   */
  constructor({ x = 0, y = 0, width = 0, corner = 0, depth = 20, seed = 1, ground = false } = {}) {
    this.x = x;
    this.y = y;
    this.width = 0;
    this.corner = corner;
    this.depth = depth;
    this.seed = seed;
    this.ground = ground;
    this.active = true;
    /** Depth of the snow at each post, in pixels. */
    this.posts = new Float32Array(1);
    /** Snow that slid over the ends and has not fallen yet. */
    this.over = [0, 0];
    this.resize(width);
  }

  resize(width) {
    width = Math.max(0, width);
    if (Math.abs(width - this.width) < 0.5) return;
    const count = Math.max(1, Math.round(width / GAP) + 1);
    const next = new Float32Array(count);
    // Keep the drifts in proportion when the element gets wider or narrower.
    if (this.width) {
      for (let i = 0; i < count; i++) next[i] = this.depthAt((i / Math.max(1, count - 1)) * this.width);
    }
    this.width = width;
    this.posts = next;
  }

  /** How deep the snow is at a distance along the ledge. */
  depthAt(along) {
    const { posts } = this;
    const at = clamp((along / (this.width || 1)) * (posts.length - 1), 0, posts.length - 1);
    const i = Math.floor(at);
    return i >= posts.length - 1 ? posts[posts.length - 1] : lerp(posts[i], posts[i + 1], at - i);
  }

  /** How far a rounded corner has fallen away at a distance along the ledge. */
  fallAt(along) {
    const { corner } = this;
    const edge = Math.min(along, this.width - along);
    if (edge >= corner) return 0;
    const reach = corner - Math.max(0, edge);
    return corner - Math.sqrt(Math.max(0, corner * corner - reach * reach));
  }

  /** How far from both ends the snow starts to thin out. */
  get rim() {
    return this.ground ? 0 : Math.min(this.width / 2, 10 + this.depth * 1.3);
  }

  /** The most snow this spot can hold. On a ledge it thins out to nothing at both ends. */
  roomAt(along) {
    if (this.ground) {
      // Hills on both sides, and a valley in the middle for whatever the page has there.
      const side = Math.abs((along / (this.width || 1)) * 2 - 1);
      return this.depth * (0.3 + 0.45 * side * side + 0.25 * hills(along / 170, 5, this.seed) * (0.6 + side));
    }
    const edge = Math.min(along, this.width - along);
    const t = clamp(edge / (this.rim || 1));
    const dome = Math.sqrt(1 - (1 - t) * (1 - t));
    return this.depth * dome * (0.8 + 0.2 * hills(along / 46, 0, this.seed));
  }

  /** The height of the snow's surface on the page. */
  topAt(along) {
    return this.y + this.fallAt(along) - this.depthAt(along);
  }

  /** Covers everything at once, up to a share of what fits. */
  fill(share = 1) {
    for (let i = 0; i < this.posts.length; i++) this.posts[i] = Math.max(this.posts[i], this.roomAt(i * GAP) * share);
  }

  /** Makes all the snow deeper or shallower by the same share, so that a cleared path stays clear. */
  scale(share) {
    for (let i = 0; i < this.posts.length; i++) this.posts[i] *= share;
  }

  /** What stays behind when snow is picked up at a spot: a thin layer, or most of a heap. */
  leftAt(along, thin) {
    return Math.max(thin, this.depthAt(along) - BITE);
  }

  /** The depth where the snow is deepest. */
  get peak() {
    let most = 0;
    for (const depth of this.posts) most = Math.max(most, depth);
    return most;
  }

  /** The total amount of snow, in square pixels. */
  get area() {
    let sum = 0;
    for (const depth of this.posts) sum += depth;
    return sum * GAP;
  }

  /**
   * Lets some snow land. Returns the part that did not fit.
   * @param {number} along where it lands
   * @param {number} area how much, in square pixels
   * @param {number} [spread] how wide the little heap is
   */
  add(along, area, spread = 9) {
    const { posts } = this;
    const from = Math.max(0, Math.ceil((along - spread) / GAP));
    const to = Math.min(posts.length - 1, Math.floor((along + spread) / GAP));
    let weight = 0;
    for (let i = from; i <= to; i++) weight += 1 - Math.abs(i * GAP - along) / spread;
    if (weight <= 0) return area;
    let left = 0;
    for (let i = from; i <= to; i++) {
      const give = (area / GAP) * ((1 - Math.abs(i * GAP - along) / spread) / weight);
      const room = Math.max(0, this.roomAt(i * GAP) - posts[i]);
      posts[i] += Math.min(give, room);
      left += Math.max(0, give - room);
    }
    return left * GAP;
  }

  /**
   * Drops a whole heap, higher than snow piles up by itself. Returns the part that went over the ends.
   * @param {number} along the middle of the heap
   * @param {number} area how much, in square pixels
   * @param {number} half how far it reaches to each side
   */
  heap(along, area, half) {
    const { posts } = this;
    const from = Math.ceil((along - half) / GAP), to = Math.floor((along + half) / GAP);
    const shape = i => (1 - ((i * GAP - along) / half) ** 2) ** 2;
    let weight = 0, over = 0;
    for (let i = from; i <= to; i++) weight += shape(i);
    for (let i = from; i <= to; i++) {
      const give = (area / GAP) * (shape(i) / weight);
      if (i > 0 && i < posts.length - 1) posts[i] += give;
      else over += give;
    }
    return over * GAP;
  }

  /**
   * Takes snow away between two points and returns how much came off.
   * @param {number} from
   * @param {number} to
   * @param {number} [share] how much of the snow to take, from 0 to 1
   * @param {number} [leave] a thin layer that stays behind
   */
  take(from, to, share = 1, leave = 0) {
    const { posts } = this;
    const a = Math.max(0, Math.ceil(from / GAP));
    const b = Math.min(posts.length - 1, Math.floor(to / GAP));
    const middle = (from + to) / 2, half = Math.max(GAP, (to - from) / 2);
    let sum = 0;
    for (let i = a; i <= b; i++) {
      const near = 1 - 0.9 * (Math.abs(i * GAP - middle) / half) ** 2;
      const gone = Math.max(0, posts[i] - leave) * clamp(share * near);
      posts[i] -= gone;
      sum += gone;
    }
    return sum * GAP;
  }

  /**
   * Steep snow slides downhill and small bumps even out. Returns what slid over each end: `[left, right]`.
   * @param {number} [soften] how much bumps even out on this pass, 0 to 0.4
   * @param {number} [rim] how far from the ends that stops. With 0, a little snow keeps trickling over them
   */
  settle(soften = 0.012, rim = 0) {
    const { posts } = this;
    const last = posts.length - 1;
    // Each pair of neighbours trades a little snow, so none is lost.
    const skip = 1 + Math.ceil(rim / GAP);
    for (let i = skip; i < last - skip; i++) {
      const trade = (posts[i] - posts[i + 1]) * soften;
      posts[i] -= trade;
      posts[i + 1] += trade;
    }
    const most = STEEPEST * GAP;
    for (let i = 0; i < last; i++) {
      if (!posts[i] && !posts[i + 1]) continue;
      const here = posts[i] - this.fallAt(i * GAP);
      const next = posts[i + 1] - this.fallAt((i + 1) * GAP);
      const extra = Math.abs(here - next) - most;
      if (extra <= 0.02) continue;
      const [high, low] = here > next ? [i, i + 1] : [i + 1, i];
      const move = Math.min(posts[high], extra * SLIDE);
      if (move <= 0.001) continue;
      posts[high] -= move;
      posts[low] += move;
    }
    const spill = [0, 0];
    if (this.ground) return spill;
    [0, last].forEach((end, side) => {
      if (posts[end] <= 0) return;
      spill[side] = posts[end] * GAP;
      posts[end] = 0;
    });
    return spill;
  }
}
