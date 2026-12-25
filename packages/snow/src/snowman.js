// Draws snowmen: the balls, a face that looks around, twig arms, and whatever they are wearing.
//
// Clothes are drawn in "head units": the head is a circle with a radius of 100 around 0,0, and y
// points down. The chest uses the same units for the ball below the head.

import { clamp, lerp, TAU } from './math.js';
import { paintBall } from './snow.js';

const paths = new Map();
const pathOf = d => {
  if (!paths.has(d)) {
    if (paths.size > 600) paths.clear();
    paths.set(d, new Path2D(d));
  }
  return paths.get(d);
};

/** Draws a list of layers, back to front. */
export function drawLayers(ctx, layers = []) {
  for (const layer of layers) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    if (typeof layer === 'function') {
      layer(ctx);
    } else {
      if (layer.inside) ctx.clip(pathOf(layer.inside));
      ctx.globalAlpha *= layer.opacity ?? 1;
      if (layer.fill) {
        ctx.fillStyle = layer.fill;
        ctx.fill(pathOf(layer.d));
      }
      if (layer.stroke) {
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = layer.width ?? 4;
        ctx.stroke(pathOf(layer.d));
      }
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- cloth

const NECK = 'M-88 44C-60 78 60 78 88 44C98 52 100 70 92 80C58 116 -58 116 -92 80C-100 70 -98 52 -88 44Z';
const TAIL = 'M-20 -4C-24 26 -26 58 -24 92L22 92C22 58 22 26 20 -4Z';

/** The marks on a scarf, for a strip that is `length` long and `half` wide to each side. */
function scarfMarks(ctx, { colors, pattern = 'plain' }, length, half, bend) {
  const [, second = colors[0], third = second, fourth = second] = colors;
  const at = (along, across) => bend(along, across);
  const poly = points => {
    ctx.beginPath();
    points.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](...at(a, b)));
    ctx.fill();
  };
  if (pattern === 'stripes' || pattern === 'blocks') {
    const step = pattern === 'stripes' ? 25 : 52;
    ctx.fillStyle = second;
    for (let a = step * 0.5; a < length; a += step) {
      const b = a + step * (pattern === 'stripes' ? 0.36 : 0.5);
      poly([[a, -half], [b, -half], [b, half], [a, half]]);
    }
  } else if (pattern === 'diamonds') {
    ctx.fillStyle = second;
    for (const edge of [-1, 1]) poly([[0, edge * half], [length, edge * half], [length, edge * half * 0.74], [0, edge * half * 0.74]]);
    for (let a = 14; a < length; a += 31) {
      for (const [size, color] of [[1, second], [0.66, third], [0.34, fourth]]) {
        ctx.fillStyle = color;
        poly([[a - 13 * size, 0], [a, -half * 0.62 * size], [a + 13 * size, 0], [a, half * 0.62 * size]]);
      }
    }
  }
}

function neckOf(ctx, outfit) {
  drawLayers(ctx, outfit.neck);
  if (!outfit.scarf) return;
  ctx.save();
  ctx.clip(pathOf(NECK));
  ctx.fillStyle = outfit.scarf.colors[0];
  ctx.fill(pathOf(NECK));
  scarfMarks(ctx, outfit.scarf, 200, 19, (along, across) => {
    const a = ((along - 100) / 100) * 1.35;
    return [Math.sin(a) * 96, 34 + Math.cos(a) * 50 + across * (0.7 + 0.3 * Math.cos(a)) + 4];
  });
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = '#1a1030';
  ctx.lineWidth = 5;
  ctx.stroke(new Path2D('M-78 62C-40 92 30 96 82 60'));
  ctx.restore();
}

function tailOf(ctx, outfit) {
  if (!outfit.scarf) return;
  ctx.save();
  ctx.strokeStyle = outfit.scarf.colors[0];
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let x = -20; x <= 18; x += 9.5) {
    ctx.beginPath();
    ctx.moveTo(x, 90);
    ctx.lineTo(x - 1, 106);
    ctx.stroke();
  }
  ctx.clip(pathOf(TAIL));
  ctx.fillStyle = outfit.scarf.colors[0];
  ctx.fill(pathOf(TAIL));
  scarfMarks(ctx, outfit.scarf, 100, 23, (along, across) => [across, along - 4]);
  ctx.restore();
}

// Clothes are drawn once per size into a picture and then reused, because some have many small parts.
const wardrobe = new WeakMap();
const PARTS = {
  hat: { box: [-170, -236, 340, 360], draw: (ctx, outfit) => drawLayers(ctx, outfit.hat) },
  neck: { box: [-130, 20, 260, 180], draw: neckOf },
  tail: { box: [-40, -14, 80, 130], draw: tailOf },
  chest: { box: [-120, -120, 240, 240], draw: (ctx, outfit) => drawLayers(ctx, outfit.chest) },
};

/** A canvas that is not on the page. */
function sheet(width, height) {
  const w = Math.max(1, Math.ceil(width)), h = Math.max(1, Math.ceil(height));
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return Object.assign(document.createElement('canvas'), { width: w, height: h });
}

function pictureOf(outfit, part, r, scale) {
  if (!wardrobe.has(outfit)) wardrobe.set(outfit, {});
  const kept = wardrobe.get(outfit);
  const zoom = (r * scale) / 100;
  const old = kept[part];
  if (old && Math.abs(old.zoom / zoom - 1) < 0.015) return old;
  const { box: [x, y, w, h], draw } = PARTS[part];
  const canvas = sheet(w * zoom + 2, h * zoom + 2);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(zoom, 0, 0, zoom, -x * zoom + 1, -y * zoom + 1);
  draw(ctx, outfit);
  return (kept[part] = { canvas, zoom, x: x - 1 / zoom, y: y - 1 / zoom });
}

const put = (ctx, { canvas, x, y, zoom }) => ctx.drawImage(canvas, x, y, canvas.width / zoom, canvas.height / zoom);
const wear = (ctx, outfit, part, r, scale) => put(ctx, pictureOf(outfit, part, r, scale));

// ---------------------------------------------------------------- face and arms

const INK = '#1d2136';

/** A carrot from its thick end at 0,0 along to `long`. */
function carrot(ctx, long) {
  ctx.fillStyle = '#f08a2e';
  ctx.beginPath();
  ctx.arc(0, 0, 13, Math.PI * 0.5, Math.PI * 1.5);
  ctx.quadraticCurveTo(long * 0.62, -9, long, 0);
  ctx.quadraticCurveTo(long * 0.62, 9, 0, 13);
  ctx.fill();
}

function face(ctx, { lookX, lookY, blink, mood, nose = true }) {
  const turn = lookX * 20, nod = lookY * 11;
  // Cheeks
  ctx.fillStyle = 'rgba(255,120,130,.28)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 55 + turn, 27 + nod, 15, 10, 0, 0, TAU);
    ctx.fill();
  }
  // Eyes
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const x = side * 33 + turn * 1.15, y = -10 + nod;
    const narrow = 1 - Math.max(0, side * lookX) * 0.25;
    const open = mood === 'asleep' ? 0 : 1 - blink;
    if (open < 0.2) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, y - 3, 10, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(x, y, 11 * narrow, 13.5 * open, 0, 0, TAU);
    ctx.fill();
  }
  // Mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  const mx = turn * 0.9 - lookX * 6, my = 44 + nod;
  ctx.beginPath();
  if (mood === 'oh') {
    ctx.fillStyle = INK;
    ctx.ellipse(mx, my + 4, 8, 10, 0, 0, TAU);
    ctx.fill();
  } else {
    const wide = mood === 'asleep' ? 9 : mood === 'glad' ? 25 : 20;
    ctx.moveTo(mx - wide, my);
    ctx.quadraticCurveTo(mx, my + wide * 0.85, mx + wide, my - 1);
    ctx.stroke();
  }
  if (!nose) return;
  // A carrot that points where the snowman looks
  const bx = turn * 0.9, by = 14 + nod;
  const way = lookX < 0 ? -1 : 1;
  const tipX = bx + way * (20 + Math.abs(lookX) * 58), tipY = by + 8 + lookY * 18;
  const angle = Math.atan2(tipY - by, tipX - bx);
  const long = Math.hypot(tipX - bx, tipY - by);
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);
  carrot(ctx, long);
  ctx.restore();
}

/** One twig arm at the side of a ball. A big belly does not make the arms any bigger. */
function arm(ctx, { x, y, r, lean }, side, size, raise, mitten) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.translate(side * r * 0.82, -0.22 * r);
  ctx.scale(side * size, size);
  ctx.rotate(-0.42 - raise);
  twig(ctx, mitten);
  ctx.restore();
}

/** How long his arms are, compared to the head and the ball they grow from. */
const armsOf = (head, body) => Math.min(body.r, head.r * 1.6) / 100;

/** A twig that starts at 0,0 and points to the right, with a mitten on its end if there is one. */
function twig(ctx, mitten) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#8a6650';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.quadraticCurveTo(34, 8, 74, -4);
  ctx.moveTo(40, 4);
  ctx.lineTo(56, 20);
  ctx.stroke();
  if (!mitten) return;
  ctx.translate(76, -5);
  ctx.fillStyle = mitten;
  ctx.beginPath();
  ctx.moveTo(-6, -15);
  ctx.bezierCurveTo(12, -26, 42, -20, 42, -1);
  ctx.bezierCurveTo(42, 19, 14, 22, -6, 15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(8, -18, 8, 14, -0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f6ead8';
  ctx.beginPath();
  ctx.roundRect(-13, -17, 11, 34, 5);
  ctx.fill();
}

/** Overshoots a little and comes back, for things that pop into place. */
const pop = t => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {any[]} tower the balls, from the bottom up
 * @param {{ lookX?: number, lookY?: number, blink?: number, mood?: string, wave?: number, sway?: number, raise?: number }} life
 * @param {{ scale: number, colors: { snow: string, shade: string, edge: string | null } }} kit
 */
export function paintSnowman(ctx, tower, life, kit) {
  const { lookX = 0.5, lookY = 0, blink = 0, mood = 'glad', wave = 0, sway = 0, raise = 0 } = life;
  const top = tower[tower.length - 1];
  const show = top.dressed;
  const outfit = top.outfit;
  const body = tower.length > 1 ? tower[tower.length - 2] : null;

  if (body && show > 0) {
    const size = armsOf(top, body) * pop(clamp(show * 1.5));
    arm(ctx, body, -1, size, raise, outfit?.mittens);
    arm(ctx, body, 1, size, raise + wave, outfit?.mittens);
  }

  tower.forEach((ball, i) => {
    paintBall(ctx, ball, kit.colors);
    const above = tower[i + 1];
    if (above) shadeUnder(ctx, ball, above, kit.colors);
    if (ball === body && show > 0.1) {
      const size = (ball.r / 100) * pop(clamp((show - 0.1) * 1.6));
      ctx.save();
      ctx.translate(ball.x, ball.y);
      ctx.rotate(ball.lean);
      ctx.scale(size, size);
      if (outfit?.chest) {
        wear(ctx, outfit, 'chest', ball.r, kit.scale);
      } else {
        for (const [x, y, r] of [[lookX * 7, -22, 7.5], [lookX * 8 + 1, 14, 8], [lookX * 7, 49, 7]]) pebble(ctx, x, y, r);
      }
      ctx.restore();
    }
  });

  if (show <= 0) return;
  ctx.save();
  ctx.translate(top.x, top.y);
  ctx.rotate(top.lean * 0.9);
  ctx.scale(top.r / 100, top.r / 100);
  ctx.save();
  ctx.globalAlpha *= clamp(show * 3);
  face(ctx, { lookX, lookY, blink, mood });
  ctx.restore();
  if (outfit) {
    const on = pop(clamp((show - 0.25) * 1.5));
    if (on > 0 && body && outfit.scarf) {
      ctx.save();
      ctx.translate(-34 + lookX * 6, 84);
      ctx.rotate(0.16 + sway);
      ctx.scale(on, on);
      wear(ctx, outfit, 'tail', top.r, kit.scale);
      ctx.restore();
    }
    if (on > 0 && body && (outfit.scarf || outfit.neck)) {
      ctx.save();
      ctx.scale(lerp(1.25, 1, on), on);
      wear(ctx, outfit, 'neck', top.r, kit.scale);
      ctx.restore();
    }
    // The hat drops onto the head.
    const drop = clamp((show - 0.45) / 0.55);
    if (drop > 0) {
      ctx.save();
      ctx.globalAlpha *= clamp(drop * 4);
      ctx.translate(lookX * 5, lookY * 4 - (1 - pop(drop)) * 120);
      ctx.rotate(lookX * 0.05 + (1 - drop) * 0.3);
      wear(ctx, outfit, 'hat', top.r, kit.scale);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Draws a stack on its way down. The one with a face keeps it until the end. */
export function paintSlump(ctx, balls, faceOf, kit) {
  balls.forEach((ball, i) => {
    paintBall(ctx, ball, kit.colors);
    const flat = ball.squash;
    if (flat > 0.9) return;
    ctx.save();
    ctx.translate(ball.x, ball.y + ball.r * flat);
    ctx.scale(1 + flat * 0.6, 1 - flat);
    ctx.translate(-ball.x, -ball.y);
    if (balls[i + 1]) shadeUnder(ctx, ball, balls[i + 1], kit.colors);
    if (ball.dressed > 0.5) {
      ctx.translate(ball.x, ball.y);
      ctx.rotate(ball.lean * 0.9);
      ctx.scale(ball.r / 100, ball.r / 100);
      face(ctx, { ...faceOf(ball), blink: 0, mood: 'oh', nose: false });
    }
    ctx.restore();
  });
}

/**
 * What a snowman can lose. Every thing is drawn around 0,0 in the units of the ball it was on.
 * `x, y` is where it was on that ball, and `foot` is how far below its middle it touches the ground.
 */
export function belongings(head, body, { lookX = 0.5 }, scale) {
  const { outfit, r } = head;
  const way = lookX < 0 ? -1 : 1;
  const things = [{
    name: 'carrot', ball: head, x: lookX * 48, y: 18, foot: 7, turn: way > 0 ? 0 : Math.PI, side: way,
    draw(ctx) {
      ctx.translate(-34, 0);
      carrot(ctx, 76);
    },
  }];
  if (outfit?.hat) {
    const hat = pictureOf(outfit, 'hat', r, scale);
    things.push({
      name: 'hat', ball: head, x: 0, y: -45, foot: 0, turn: 0, side: way,
      draw(ctx) {
        ctx.translate(0, 45);
        put(ctx, hat);
      },
    });
  }
  if (!body) return things;
  if (outfit?.scarf || outfit?.neck) {
    const neck = pictureOf(outfit, 'neck', r, scale), tail = outfit.scarf && pictureOf(outfit, 'tail', r, scale);
    things.push({
      name: 'scarf', ball: head, x: 0, y: 72, foot: 14, turn: 0, side: -way,
      draw(ctx, loose) {
        ctx.scale(1, 1 - loose * 0.3);
        ctx.translate(0, -72);
        if (tail) {
          ctx.save();
          ctx.translate(-34, 84);
          ctx.rotate(0.16 + loose * 1.1);
          put(ctx, tail);
          ctx.restore();
        }
        put(ctx, neck);
      },
    });
  }
  for (const side of [-1, 1]) {
    things.push({
      name: 'twig', ball: body, size: armsOf(head, body), x: side * 82, y: -22, foot: -16, turn: side * -0.42, side,
      draw(ctx) {
        ctx.scale(side, 1);
        twig(ctx, outfit?.mittens);
      },
    });
  }
  return things;
}

function pebble(ctx, x, y, r) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** The shade that a ball throws on the one it stands on. Without it, white on white would be one blob. */
function shadeUnder(ctx, ball, above, { shade }) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, TAU);
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(above.x + above.r * 0.08, above.y + above.r * 0.16, above.r * 1.02, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A snowman's balls in good proportions, standing on `y`. */
export function standing({ x = 0, y = 0, size = 100, balls = 3, outfit = null, lean = 0.03 } = {}) {
  const parts = balls === 2 ? [1, 0.7] : [1, 0.75, 0.56];
  // The height of the stack for a bottom ball with a radius of 1.
  const tall = parts.reduce((sum, r, i) => sum + (i ? r * 0.8 + parts[i - 1] * 0.92 : r), 0) + parts[parts.length - 1];
  const unit = size / tall;
  const tower = [];
  parts.forEach((part, i) => {
    const r = part * unit, base = tower[i - 1] ?? null;
    const reach = base ? r * 0.8 + base.r * 0.92 : 0;
    const tilt = base ? lean * (i % 2 ? 1 : -1.4) : 0;
    tower.push({
      r, turn: 0, base, squash: 0, lean: tilt, outfit: null, dressed: 0,
      x: base ? base.x + Math.sin(tilt) * reach : x,
      y: base ? base.y - Math.cos(tilt) * reach : y - r,
    });
  });
  Object.assign(tower[tower.length - 1], { outfit, dressed: 1 });
  return tower;
}
