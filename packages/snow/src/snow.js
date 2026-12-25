// What snow looks like here: plain, flat and white. Everything is one color with one faint shade on
// the side away from the light. There is no texture and no shine, so a frame costs next to nothing.

import { hills, TAU } from './math.js';

/** Colors from dark to bright: a shade, then the snow. With three of them, the first one is an outline. */
export const palettes = {
  moon: ['#dcdee4', '#f7f7f8'],
  dawn: ['#efd5d1', '#fdf5f2'],
  aurora: ['#cbe4dd', '#f1faf7'],
  // White snow would disappear on a white page, so there it has an outline.
  day: ['#a9b8cc', '#dde5ee', '#ffffff'],
};

/** The colors to draw with, for a name or for a list of your own. */
export function paletteOf(palette) {
  const list = Array.isArray(palette) && palette.length ? palette : palettes[palette] ?? palettes.moon;
  const [snow, shade = snow, edge = null] = [...list].reverse();
  return { snow, shade, edge };
}

// A ball is pressed by hand, so it is not perfectly round. That is also how you can see that it rolls.
const LUMPS = [0, 0.7, -0.6, 0.4, 1, -0.2, -1, 0.3, 0.9, -0.7, 0.2, -0.5];
const ROUND = 1 / Math.cos(Math.PI / LUMPS.length);

/** The outline of a ball with a radius of 1, as a smooth line around it. */
function outline(ctx, turn) {
  const count = LUMPS.length;
  const at = i => {
    const way = turn + (i / count) * TAU, far = ROUND * (1 + LUMPS[i % count] * 0.02);
    return [Math.cos(way) * far, Math.sin(way) * far];
  };
  ctx.beginPath();
  for (let i = 0; i <= count; i++) {
    const [x, y] = at(i), [nextX, nextY] = at(i + 1);
    if (i) ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    else ctx.moveTo((x + nextX) / 2, (y + nextY) / 2);
  }
}

/** Draws a ball. The shade is what a larger circle leaves over when it moves up and to the left, towards the light. */
export function paintBall(ctx, { x, y, r, turn, squash = 0 }, { snow, shade, edge }) {
  ctx.save();
  ctx.translate(x, y + r * squash);
  ctx.scale(r * (1 + squash * 0.6), r * (1 - squash));
  outline(ctx, turn);
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.4 / r;
    ctx.stroke();
  }
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = snow;
  ctx.beginPath();
  ctx.arc(-0.17, -0.2, 1.08, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the snow on a ledge. Its lower edge is a little uneven and laps over the border of the element.
 * The shade is what the same shape leaves over when it moves up and to the left, so it lies on the slopes
 * that face away from the light and along the lower edge.
 */
export function paintDrift(ctx, ledge, { snow, shade, edge }) {
  const { x, posts, width, seed, ground } = ledge;
  const last = posts.length - 1;
  if (last < 2) return;
  const step = width / last;
  const top = [], low = [], inner = [];
  for (let i = 0; i <= last; i++) {
    const base = ledge.y + ledge.fallAt(i * step);
    const lap = ground ? 2 : Math.min(posts[i], 1.4 + hills((i * step) / 23, 3, seed) ** 2 * 5.4);
    top.push(base - posts[i]);
    low.push(base + lap);
    inner.push(ground ? base + 9 : base + lap - Math.min(4.6, (posts[i] + lap) * 0.3));
  }
  // A smooth line through the posts, from one end to the other.
  const line = (path, height, from, to) => {
    const way = to > from ? 1 : -1;
    path.lineTo(x + from * step, height[from]);
    for (let i = from + way; i !== to; i += way) {
      path.quadraticCurveTo(x + i * step, height[i], x + (i + way / 2) * step, (height[i] + height[i + way]) / 2);
    }
    path.lineTo(x + to * step, height[to]);
  };
  const all = new Path2D();
  line(all, top, 0, last);
  line(all, low, last, 0);
  ctx.save();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.4;
    ctx.stroke(all);
  }
  ctx.fillStyle = shade;
  ctx.fill(all);
  ctx.clip(all);
  const [left, up] = ground ? [30, 8] : [9, 3];
  const light = new Path2D();
  ctx.translate(-left, -up);
  line(light, top, 0, last);
  // The ground goes on beyond the window.
  if (ground) light.lineTo(x + width + left, top[last]);
  light.lineTo(x + width + (ground ? left : 0), inner[last] + up);
  line(light, inner.map(y => y + up), last, 0);
  ctx.fillStyle = snow;
  ctx.fill(light);
  ctx.restore();
}
