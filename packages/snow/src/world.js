// The world holds everything that moves: falling flakes, loose powder and snowballs.
// It knows nothing about the page or about drawing, so it also runs in Node for the tests.
//
// Snow is never made up on the way: what a ball picks up is taken from a ledge, and what
// breaks off a ball flies as powder until it lands on a ledge again.

import { clamp, ease, TAU } from './math.js';

const STEP = 1 / 120;
const GRAVITY = 1700;
const PACKED = 1.45;          // rolled snow is denser than loose snow
const PRESS = 0.5;            // how far a ball presses into loose snow
const HUG = 20;               // a held ball keeps rolling until it is lifted this far
const CARELESS = 150;         // a hand that is slower than this is about to take hold of something, so it moves nothing
const SMALLEST = 6;
const LARGEST = 34;
const SHATTER = 880;          // speed at which a ball breaks, in pixels per second
const TALLEST = 3;            // one ball more than this and the whole snowman comes down
const FITS = [0.42, 0.8];     // how much snow a ball should have, compared to the one it stands on
const GASP = 0.07;            // the moment before he does, in seconds
const CROWD = 14;             // most balls at one time
const DUST = 420;             // most powder grains at one time

export const radiusOf = area => Math.sqrt(area / (Math.PI * PACKED));
export const areaOf = radius => Math.PI * PACKED * radius * radius;

/**
 * @typedef {object} Ball
 * @property {number} x
 * @property {number} y
 * @property {number} vx
 * @property {number} vy
 * @property {number} r radius in pixels
 * @property {number} area how much snow is in it
 * @property {number} turn how far it has rolled, in radians
 * @property {number} spin
 * @property {Ball | null} base the ball it stands on
 * @property {Ball | null} rider the ball that stands on it
 * @property {number} lean how far it leans on its base
 * @property {number} leaning how fast that changes
 * @property {import('./ledge.js').Ledge | null} ledge what it rests on
 * @property {number} airborne seconds since it last touched something
 * @property {number} squash
 * @property {number} dressed 0 to 1, how much of the face and clothes is showing
 * @property {any} outfit
 * @property {{ x: number, y: number, gripX: number, gripY: number } | null} held
 * @property {boolean} swept a passing hand made it, so it never lands on another one by accident
 */

export class World {
  /** @param {{ random?: () => number, emit?: (type: string, detail: any) => void }} [options] */
  constructor({ random = Math.random, emit = () => {} } = {}) {
    this.random = random;
    this.emit = emit;
    this.width = 0;
    this.height = 0;
    /** How hard it snows, 0 to 1, and up to 3 in a storm. */
    this.amount = 0.5;
    /** Steady wind, -1 (left) to 1 (right). */
    this.wind = 0;
    this.thaw = 0;
    this.time = 0;
    /** @type {import('./ledge.js').Ledge[]} */
    this.ledges = [];
    /** @type {Ball[]} */
    this.balls = [];
    this.flakes = [];
    this.powder = [];
    /** Snowmen that are coming down. Their balls are no longer in `balls`: they are turning into a heap. */
    this.slumps = [];
    /** Boxes a thrown ball can hit: `{ x, y, width, height, element }`. */
    this.targets = [];
    /** @type {Ball | null} the ball a held one would land on */
    this.seat = null;
    this.spare = 0;
    /** What a passing hand has gathered so far, and in which direction it goes. */
    this.sweeping = { way: 0, area: 0 };
    this.chooseOutfit = () => null;
  }

  /** The wind right now, gusts included, in pixels per second. */
  get breeze() {
    const gust = Math.sin(this.time * 0.61) * 0.5 + Math.sin(this.time * 1.37 + 2) * 0.3;
    return this.wind * 150 + (6 + Math.abs(this.wind) * 60 + this.amount * 12) * gust;
  }

  /** Is anything still moving, apart from falling flakes? */
  get busy() {
    return this.powder.length > 0 || this.slumps.length > 0 || this.thaw > 0
      || this.balls.some(b => b.held || Math.abs(b.vx) + Math.abs(b.vy) > 3 || Math.abs(b.leaning) > 0.02);
  }

  step(dt) {
    dt = clamp(dt, 0, 0.1);
    this.time += dt;
    this.fallFlakes(dt);
    this.fallPowder(dt);
    this.spare += dt;
    while (this.spare >= STEP) {
      this.spare -= STEP;
      this.moveBalls(STEP);
    }
    this.bringDown(dt);
    this.finish(dt);
  }

  // ---------------------------------------------------------------- falling snow

  /** Falling gets faster in heavy snow and in wind. */
  get hurry() {
    return 1 + Math.min(2, this.amount) * 0.35 + Math.abs(this.wind) * 0.9;
  }

  newFlake(anywhere) {
    const { random, width, height } = this;
    const near = random() ** 1.7;
    const fall = 46 + near * 52 + random() * 14;
    // Snow comes in over the top, and when it is windy over one side too: over each as much as the
    // wind carries through it. That way it is equally thick everywhere.
    const along = this.breeze * (0.45 + near * 0.55);
    const side = Math.abs(along) * height, top = fall * this.hurry * width;
    let x = random() * width, y = -8 - random() * 20;
    if (anywhere) y = random() * height;
    else if (random() * (side + top) < side) [x, y] = [along > 0 ? -10 : width + 10, random() * height];
    return {
      x, y, near, fall,
      size: 0.8 + near * 2.1,
      sway: 5 + random() * 13,
      beat: 0.5 + random() * 0.9,
      phase: random() * TAU,
    };
  }

  fallFlakes(dt) {
    const { flakes, width, height, breeze, hurry } = this;
    const wanted = Math.min(1200, (width * height * this.amount) / 2800);
    if (!flakes.length && this.time < 1) {
      for (let i = 0; i < wanted; i++) flakes.push(this.newFlake(true));
    } else {
      this.due = (this.due ?? 0) + wanted * (Math.abs(breeze) * 0.65 / width + (72 * hurry) / height) * dt;
      for (; this.due >= 1; this.due--) if (flakes.length < 1300) flakes.push(this.newFlake(false));
    }

    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      const before = f.y;
      f.phase += f.beat * dt * 2;
      f.x += (breeze * (0.45 + f.near * 0.55) + Math.sin(f.phase) * f.sway) * dt;
      f.y += f.fall * hurry * dt;
      const landed = this.landing(f.x, before, f.y);
      if (landed) landed.add(f.x - landed.x, 8 + f.near * 17, 8);
      if (landed || f.y > height + 10 || (breeze < 0 ? f.x < -20 : f.x > width + 20)) {
        flakes[i] = flakes[flakes.length - 1];
        flakes.pop();
      }
    }
  }

  /** The ledge that something falling from one height to another has just reached. */
  landing(x, from, to) {
    for (const ledge of this.ledges) {
      if (!ledge.active || x < ledge.x || x > ledge.x + ledge.width) continue;
      const top = ledge.topAt(x - ledge.x);
      if (from <= top + 1 && to >= top) return ledge;
    }
    return null;
  }

  /** The ledge whose snow covers this point. */
  inSnow(x, y) {
    return this.ledges.find(ledge => {
      const along = x - ledge.x;
      return ledge.active && along >= 0 && along <= ledge.width && y >= ledge.topAt(along) && y <= ledge.y + ledge.fallAt(along);
    }) ?? null;
  }

  /** Throws loose snow into the air. */
  puff(x, y, area, { speed = 90, up = 0.6, vx = 0, vy = 0, spread = 4, grains = 0 } = {}) {
    if (area <= 0) return;
    const { random } = this;
    const count = Math.max(1, Math.min(grains || Math.round(4 + Math.sqrt(area) * 0.7), DUST - this.powder.length));
    if (this.powder.length >= DUST) return;
    for (let i = 0; i < count; i++) {
      const way = random() * TAU, push = speed * (0.25 + random());
      this.powder.push({
        x: x + (random() - 0.5) * spread * 2,
        y: y + (random() - 0.5) * spread,
        vx: vx + Math.cos(way) * push,
        vy: vy + Math.sin(way) * push * 0.7 - push * up,
        area: area / count,
        size: clamp(0.7 + Math.sqrt(area / count) * 0.24 * (0.6 + random() * 0.8), 0.7, 4.2),
        age: 0,
        drip: false,
      });
    }
  }

  fallPowder(dt) {
    const { powder } = this;
    for (let i = powder.length - 1; i >= 0; i--) {
      const p = powder[i];
      const before = p.y;
      p.age += dt;
      if (p.drip) {
        p.vy += 900 * dt;
      } else {
        p.vx = ease(p.vx, this.breeze * 0.6, 1.9, dt);
        p.vy = ease(p.vy + 760 * dt, 0, 1.5, dt);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let gone = p.age > 5 || p.y > this.height + 12;
      if (!p.drip && p.vy > 0) {
        const ledge = this.landing(p.x, before, p.y);
        if (ledge) {
          ledge.add(p.x - ledge.x, p.area, ledge.ground ? 16 : 7);
          gone = true;
        }
      }
      if (gone) {
        powder[i] = powder[powder.length - 1];
        powder.pop();
      }
    }
  }

  // ---------------------------------------------------------------- snowballs

  /** @returns {Ball} */
  addBall(x, y, r, extra = {}) {
    const ball = {
      x, y, vx: 0, vy: 0, r, area: areaOf(r),
      turn: this.random() * TAU, spin: 0,
      base: null, rider: null, lean: 0, leaning: 0, settleLean: 0,
      ledge: null, airborne: 1, squash: 0, dressed: 0, outfit: null, rolled: 0, held: null, swept: false,
      ...extra,
    };
    this.balls.push(ball);
    if (this.balls.length > CROWD) {
      const smallest = this.balls
        .filter(b => b !== ball && !b.held && !b.base && !b.rider)
        .sort((a, b) => a.r - b.r)[0];
      if (smallest) this.crumble(smallest, 60);
    }
    return ball;
  }

  /** Breaks a ball back into powder. */
  crumble(ball, speed = 150) {
    const at = this.balls.indexOf(ball);
    if (at < 0) return;
    this.balls.splice(at, 1);
    if (this.seat === ball) this.seat = null;
    if (ball.base) this.unstick(ball);
    if (ball.rider) this.unstick(ball.rider);
    this.puff(ball.x, ball.y, ball.area, {
      speed, vx: ball.vx * 0.25, vy: -Math.abs(ball.vy) * 0.12,
      spread: ball.r * 0.8, grains: Math.round(10 + ball.r * 1.3),
    });
    this.emit('burst', { x: ball.x, y: ball.y, size: ball.r, outfit: ball.dressed > 0.5 ? ball.outfit : null });
  }

  /** Puts one ball on top of another so that they stay together. */
  stick(ball, base) {
    if (base.rider || base === ball || this.standsOn(base, ball)) return false;
    if (ball.base) this.unstick(ball);
    ball.base = base;
    base.rider = ball;
    ball.lean = clamp(Math.atan2(ball.x - base.x, base.y - ball.y), -0.7, 0.7);
    ball.leaning = clamp((ball.vx - base.vx) / (ball.r + base.r), -4, 4) * 0.4;
    ball.settleLean = (this.random() - 0.5) * 0.09;
    ball.spin = 0;
    ball.ledge = null;
    // Whoever has to come down does so when this step is over: when he has one ball too many, or when he
    // was here before this one. There is one snowman at a time, and that is the newest.
    const all = this.towerOf(ball);
    if (all.length > TALLEST) {
      all[0].leaves = 'crowded';
      return true;
    }
    for (const [other] of this.snowmen) if (other !== all[0]) other.leaves = 'replaced';
    const top = all[all.length - 1];
    // Two balls make a face, and with the third one come the clothes. While the package builds a snowman, the
    // ball in the middle stays bare until the head is on.
    if (!top.bare) top.outfit ??= all.find(b => b.outfit)?.outfit ?? (all.length === TALLEST ? this.chooseOutfit() : null);
    this.emit('snowman', { balls: all.length, x: top.x, y: top.y, outfit: top.outfit });
    return true;
  }

  unstick(ball) {
    if (!ball.base) return;
    ball.base.rider = null;
    ball.base = null;
    ball.airborne = 0;
  }

  /** Does the first ball stand on the second, directly or through others? */
  standsOn(upper, lower) {
    for (let b = upper.base; b; b = b.base) if (b === lower) return true;
    return false;
  }

  /** Every ball stacked together with this one, from the bottom up. */
  towerOf(ball) {
    let bottom = ball;
    while (bottom.base) bottom = bottom.base;
    const all = [];
    for (let b = bottom; b; b = b.rider) all.push(b);
    return all;
  }

  /** Stacks of two or three balls, each from the bottom up. Only while one makes way for another there are two of them. */
  get snowmen() {
    return this.balls.filter(b => b.base && !b.rider).map(b => this.towerOf(b));
  }

  /** Would these two be too tall together? Then it no longer matters how well one fits on the other. */
  tooMany(upper, lower) {
    return this.towerOf(upper).length + this.towerOf(lower).length > TALLEST;
  }

  weight(ball) {
    let sum = 0;
    for (let b = ball; b; b = b.rider) sum += b.area;
    return ball.held ? sum * 6 : sum;
  }

  gap(ball) {
    return ball.r * 0.8 + ball.base.r * 0.92;
  }

  moveBalls(h) {
    const { balls } = this;
    this.seat = null;
    for (const b of balls) {
      if (b.base) continue;
      const was = b.vx;
      if (b.held) {
        const seat = this.seatFor(b);
        if (seat) this.seat = seat;
        const goalX = seat ? b.held.x + b.held.gripX + (seat.x - b.held.x - b.held.gripX) * 0.6 : b.held.x + b.held.gripX;
        let goalY = b.held.y + b.held.gripY;
        const rest = seat ? null : this.restUnder(b);
        // A hand never follows a ledge exactly, so close to the snow the ball stays down and rolls.
        if (rest !== null && goalY > rest - HUG - b.r * 0.3) goalY = rest + 2;
        b.vx += ((goalX - b.x) * 950 - b.vx * 58) * h;
        b.vy += ((goalY - b.y) * 950 - b.vy * 58) * h;
      } else {
        b.vy += GRAVITY * h;
        b.vx += (this.breeze - b.vx) * 0.0016 * (b.airborne > 0.05 ? 1 : 0);
      }
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.airborne += h;
      if (b.airborne > 0.06) b.ledge = null;
      for (const ledge of this.ledges) if (ledge.active) this.touchLedge(b, ledge, h);
      b.jolt = (b.vx - was) / h;
      b.turn += b.spin * h;
    }
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) this.touchBall(balls[i], balls[j]);
    }
    for (const b of balls) if (!b.base && b.rider) this.carry(b, h);
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      if (b?.broken) this.crumble(b, 120 + Math.min(260, b.broken * 0.16));
      else if (b?.leaves) this.collapse(b);
    }
  }

  /** How deep a ball sinks in at a spot. Small balls do not disappear in deep snow. */
  sinkOf(b, ledge, along) {
    return Math.min(ledge.depthAt(along) * PRESS, b.r * 0.45);
  }

  /** The height of a ball's middle when it lies on whatever is under it, or null over nothing. */
  restUnder(b) {
    for (const ledge of this.ledges) {
      const along = b.x - ledge.x;
      if (!ledge.active || along < 0 || along > ledge.width || b.y > ledge.y + 2) continue;
      const rest = ledge.topAt(along) + this.sinkOf(b, ledge, along) - b.r;
      if (rest - b.y < b.r + HUG * 2.5) return rest;
    }
    return null;
  }

  /**
   * Two balls that do not suit each other trade snow until they do, so that nobody ends up with a tiny head on a
   * giant belly. None is lost on the way.
   */
  suit(upper, lower, h) {
    const share = clamp(upper.area / lower.area, FITS[0], FITS[1]);
    const goal = ((upper.area + lower.area) * share) / (1 + share);
    const trade = (goal - upper.area) * Math.min(1, 6 * h);
    if (Math.abs(trade) < 0.01) return;
    this.grow(upper, trade);
    this.grow(lower, -trade);
  }

  /** Moves the balls that stand on this one. A stack sways when it is pushed, and topples if it sways too far. */
  carry(bottom, h) {
    const jolt = clamp(bottom.jolt || 0, -26000, 26000);
    for (let b = bottom.rider; b; b = b.rider) {
      const base = b.base;
      this.suit(b, base, h);
      const reach = this.gap(b);
      b.leaning += (-(b.lean - b.settleLean) * 210 - b.leaning * 7.5 - (jolt / reach) * 0.3) * h;
      b.lean += b.leaning * h;
      const x = base.x + Math.sin(b.lean) * reach;
      const y = base.y - Math.cos(b.lean) * reach;
      b.vx = (x - b.x) / h;
      b.vy = (y - b.y) / h;
      b.x = x;
      b.y = y;
      b.airborne = base.airborne;
      if (Math.abs(b.lean) > 0.85) {
        b.vx = clamp(b.vx, -500, 500);
        b.vy = clamp(b.vy, -300, 300);
        this.unstick(b);
        this.emit('topple', { x: b.x, y: b.y });
        return;
      }
    }
  }

  touchLedge(b, ledge, h) {
    const along = b.x - ledge.x;
    if (along < -b.r || along > ledge.width + b.r || b.y - b.r > ledge.y + 60 || b.y + b.r < ledge.y - ledge.depthAt(along)) return;
    const c = ledge.corner;
    let nx = 0, ny = -1, depth;
    const cushion = ledge.depthAt(along) - this.sinkOf(b, ledge, along);
    if (along >= c && along <= ledge.width - c) {
      depth = b.y + b.r - (ledge.y - cushion);
      // A ball that comes from below passes in front of the ledge until its middle is above the edge.
      if (depth <= 0 || b.y > ledge.y + 2) return;
      if (!b.held) {
        const slope = ledge.depthAt(along + 5) - ledge.depthAt(along - 5);
        if (Math.abs(slope) > 2.4) nx = -clamp(slope * 0.05, -0.4, 0.4);
      }
    } else {
      const cx = along < c ? c : ledge.width - c;
      const dx = along - cx, dy = b.y - (ledge.y + c);
      const far = Math.hypot(dx, dy) || 1;
      depth = c + b.r + cushion - far;
      if (depth <= 0 || b.y > ledge.y + 2) return;
      nx = dx / far;
      ny = dy / far;
    }
    const out = Math.min(depth, 3.5);
    b.x += nx * out;
    b.y += ny * out;
    const into = b.vx * nx + b.vy * ny;
    if (into < 0) {
      const hit = -into;
      b.vx -= into * nx * 1.05;
      b.vy -= into * ny * 1.05;
      if (!b.held && b.airborne > 0.05) this.land(b, ledge, hit);
    }
    b.airborne = 0;
    b.ledge = ledge;

    // Rolling: the ball turns as it travels, slows down in the snow and picks some of it up.
    const speed = b.vx;
    if (b.rider) {
      if (!b.held) b.vx -= clamp(speed, -1700 * h, 1700 * h);
      b.spin = 0;
    } else {
      b.spin = ease(b.spin, speed / b.r, 60, h);
      if (!b.held) b.vx -= clamp(speed, -(190 + Math.abs(speed) * 0.9) * h, (190 + Math.abs(speed) * 0.9) * h);
      b.rolled += Math.abs(speed / b.r) * h;
    }
    const moved = Math.abs(speed) * h;
    if (moved > 0.03 && b.r < LARGEST) {
      const half = b.r * 0.5 + 4;
      const got = ledge.take(along - half, along + half, clamp((moved / half) * 0.85), ledge.leftAt(along, 1.5));
      const crumb = got > 3 && this.random() < 0.04 ? 2 : 0;
      this.grow(b, got - crumb);
      this.puff(b.x - Math.sign(speed) * b.r * 0.5, ledge.topAt(along), crumb, { speed: 40, vx: speed * 0.2, grains: 1 });
    }
  }

  grow(ball, area) {
    ball.area += area;
    ball.r = radiusOf(ball.area);
  }

  land(b, ledge, hit) {
    if (hit < 120) return;
    const along = b.x - ledge.x;
    if (hit > SHATTER && !b.broken) b.broken = hit;
    b.squash = Math.max(b.squash, Math.min(0.24, hit / 3600));
    const loose = ledge.take(along - b.r, along + b.r, clamp(hit / 1600, 0, 0.5), ledge.leftAt(along, 1));
    this.puff(b.x, ledge.topAt(along) - 2, loose, { speed: 40 + hit * 0.16, up: 0.9, spread: b.r });
    if (b.rider && hit > 520) this.unstick(b.rider);
    this.emit('land', { x: b.x, y: b.y, speed: hit, size: b.r });
  }

  touchBall(a, b) {
    if (a.base === b || b.base === a) return;
    const dx = b.x - a.x, dy = b.y - a.y;
    const reach = a.r + b.r;
    const far = Math.hypot(dx, dy) || 0.01;
    if (far >= reach) return;
    const [upper, lower] = a.y < b.y ? [a, b] : [b, a];
    if (this.standsOn(upper, lower)) return;
    const nx = dx / far, ny = dy / far;
    const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;

    if (upper === this.heldOne && this.seat === lower) {
      // Resting a held ball on another one must not push the lower one away.
      upper.y -= (reach - far) * 0.5;
      upper.vy = Math.min(upper.vy, 0);
      return;
    }
    const above = lower.y - upper.y;
    if (above > reach * 0.5 && !upper.held && !upper.swept && !upper.base && !lower.rider && into < 620 && lower.airborne < 0.05
      && (this.tooMany(upper, lower) || (Math.abs(upper.x - lower.x) < lower.r * 0.72 && upper.r < lower.r * 1.3))) {
      upper.squash = Math.max(upper.squash, Math.min(0.2, into / 2600));
      this.stick(upper, lower);
      return;
    }
    if (into > SHATTER * 0.75) {
      const [small, big] = a.r < b.r ? [a, b] : [b, a];
      if (!small.held) small.broken = into;
      if (!small.held && !big.held) big.vx += Math.sign(big.x - small.x) * Math.min(320, into * 0.25);
      for (const one of this.towerOf(big)) if (one.base) one.leaning += Math.sign(big.x - small.x) * 5;
      return;
    }
    // Balls that belong to a stack pass the push on to the bottom one.
    const rootA = this.towerOf(a)[0], rootB = this.towerOf(b)[0];
    if (rootA === rootB) return;
    const wa = this.weight(rootA), wb = this.weight(rootB);
    const shareA = wb / (wa + wb), shareB = wa / (wa + wb);
    const push = (reach - far) * 0.6;
    rootA.x -= nx * push * shareA;
    rootB.x += nx * push * shareB;
    if (!a.base) a.y -= ny * push * shareA;
    if (!b.base) b.y += ny * push * shareB;
    if (into > 0) {
      rootA.vx -= nx * into * shareA * 1.02;
      rootB.vx += nx * into * shareB * 1.02;
      if (!a.base) a.vy -= ny * into * shareA;
      if (!b.base) b.vy += ny * into * shareB;
    }
  }

  // ---------------------------------------------------------------- coming down

  /** A stack gives way. From here on it is a heap in the making. */
  collapse(bottom) {
    const balls = this.towerOf(bottom);
    const replaced = bottom.leaves === 'replaced';
    bottom.leaves = '';
    // It may have lost a ball since, and then it stands after all.
    if (balls.length < 2 || (!replaced && balls.length <= TALLEST)) return;
    const { ledge, x } = bottom;
    if (!ledge) return balls.forEach(b => this.crumble(b));
    const area = balls.reduce((sum, b) => sum + b.area, 0);
    for (const b of balls) {
      this.balls.splice(this.balls.indexOf(b), 1);
      if (this.seat === b) this.seat = null;
      // Measured from the ledge from now on, so that they come along when it moves.
      Object.assign(b, { x: b.x - ledge.x, y: b.y - ledge.y, base: null, rider: null, held: null });
      b.from = b.y;
      b.drift = (this.random() - 0.5) * 50;
    }
    this.slumps.push({ ledge, balls, area, left: area, along: x - ledge.x, half: 1.55 * Math.sqrt(area), age: 0, speed: 60, fallen: 0 });
    const head = balls.filter(b => b.outfit && b.dressed > 0.5).pop();
    this.emit('collapse', { x, y: ledge.topAt(x - ledge.x), balls: balls.length, outfit: head?.outfit ?? null, replaced });
  }

  /**
   * Everything above falls as one, and what reaches the ledge turns into a heap there. That is how a
   * real tower goes: from the bottom up, with the head on top until the end.
   */
  bringDown(dt) {
    for (const slump of this.slumps) {
      const { ledge, balls, area, along, half } = slump;
      const gasp = clamp(slump.age / GASP) * 0.1;
      slump.age += dt;
      if (slump.age > GASP) {
        slump.speed += GRAVITY * dt;
        slump.fallen += slump.speed * dt;
      }
      let down = 0;
      for (const b of balls) {
        const ground = ledge.fallAt(b.x);
        const y = b.from * (1 - gasp) + slump.fallen;
        const crushed = clamp((y + b.r - ground) / (b.r * 2));
        b.squash = Math.max(gasp, crushed);
        b.y = Math.min(y, ground - b.r);
        if (slump.fallen) b.x += b.drift * dt;
        down += b.area * crushed;
      }
      const share = down / area;
      const snow = slump.left - (area - down);
      if (snow <= 0) continue;
      slump.left -= snow;
      // Some of it is blown out to both sides, most of it stays.
      const loose = snow * (share < 0.6 ? 0.22 : 0.08);
      const wide = half * (0.5 + share * 0.5);
      const over = ledge.heap(along, snow - loose, wide);
      for (const side of [-1, 1]) {
        const x = along + side * wide * 0.5;
        this.puff(ledge.x + x, ledge.topAt(x) - 3, (loose + over) / 2, { speed: 70, up: 0.9, vx: side * 170, spread: 7, grains: 4 });
      }
    }
    this.slumps = this.slumps.filter(slump => slump.left > 0.01);
  }

  // ---------------------------------------------------------------- hands

  get heldOne() {
    return this.balls.find(b => b.held) ?? null;
  }

  /** What is under a point: a ball, loose snow, or nothing. */
  find(x, y, reach = 5) {
    let ball = null, best = reach;
    for (const b of this.balls) {
      const far = Math.hypot(x - b.x, y - b.y) - b.r;
      if (far < best) {
        best = Math.min(far, 0);
        ball = b;
      }
    }
    if (ball) return { ball, ledge: null };
    for (const ledge of this.ledges) {
      const along = x - ledge.x;
      if (!ledge.active || along < 6 || along > ledge.width - 6 || ledge.depthAt(along) < 2) continue;
      if (y > ledge.topAt(along) - reach - 3 && y < ledge.y + ledge.fallAt(along) + Math.min(reach, 7)) return { ball: null, ledge };
    }
    return null;
  }

  /** Takes hold of a ball, or scoops a new one out of loose snow. */
  grab(x, y, reach = 5) {
    const found = this.find(x, y, reach);
    if (!found) return null;
    let { ball } = found;
    const { ledge } = found;
    if (!ball && ledge) {
      const along = x - ledge.x;
      const area = Math.max(ledge.take(along - 13, along + 13, 0.8, ledge.leftAt(along, 0.8)), areaOf(SMALLEST));
      const r = radiusOf(area);
      ball = this.addBall(x, ledge.topAt(along) - r * 0.6, r, { area, ledge, airborne: 0 });
      this.puff(x, ledge.topAt(along), ledge.take(along - 16, along + 16, 0.06, ledge.leftAt(along, 0.5)), { speed: 45, grains: 4 });
      this.emit('scoop', { x, y, size: r });
    }
    this.unstick(ball);
    ball.placed = ball.swept = false;
    ball.held = { x, y, gripX: clamp(ball.x - x, -ball.r, ball.r), gripY: clamp(ball.y - y, -ball.r, ball.r) };
    ball.vx = ball.vy = 0;
    return ball;
  }

  /** Moves the hand. */
  reach(x, y) {
    const ball = this.heldOne;
    if (ball) Object.assign(ball.held, { x, y });
  }

  /** Lets go, with the speed of the hand. */
  release(vx = 0, vy = 0) {
    const ball = this.heldOne;
    if (!ball) return;
    ball.held = null;
    const seat = this.seatFor(ball);
    if (seat && Math.hypot(vx, vy) < 700) {
      ball.vx = ball.vy = 0;
      ball.squash = 0.12;
      this.stick(ball, seat);
      return;
    }
    const speed = Math.hypot(vx, vy);
    const cap = speed > 1900 ? 1900 / speed : 1;
    ball.vx = vx * cap;
    ball.vy = vy * cap;
    if (speed > 350) this.emit('throw', { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy });
  }

  /** The ball this one would come to stand on if it were let go here. */
  seatFor(ball) {
    let best = null, bestGap = Infinity;
    for (const b of this.balls) {
      if (b === ball || b.rider || b.held || b.airborne > 0.1 || this.standsOn(b, ball)) continue;
      const side = Math.abs(ball.x - b.x), above = b.y - ball.y, sum = b.r + ball.r;
      if (side > b.r * 0.85 || above < sum * 0.42 || above > sum * 1.75) continue;
      if (ball.r > b.r * 1.3 && !this.tooMany(ball, b)) continue;
      if (above + side < bestGap) {
        bestGap = above + side;
        best = b;
      }
    }
    return best;
  }

  /**
   * A hand passes through the snow without taking hold of anything. It clears a path: a little of the snow flies up,
   * and the rest becomes a ball that rolls ahead of the hand. On the ground there is too much of it for that, so some
   * of it is pushed into a ridge, and the rest goes over the edge of the window.
   */
  sweep(from, to, seconds) {
    const far = to.x - from.x, way = Math.sign(far);
    const speed = Math.min(900, Math.abs(far) / Math.max(seconds, 0.004));
    if (Math.abs(far) < 1 || speed < CARELESS || seconds > 0.2) return;
    if (way !== this.sweeping.way) this.sweeping = { way, area: 0 };
    for (const ledge of this.ledges) {
      const along = to.x - ledge.x, foot = ledge.y + ledge.fallAt(along);
      if (!ledge.active || along < 4 || along > ledge.width - 4 || to.y > foot + 7 || to.y < ledge.topAt(along) - 4) continue;
      const start = way * Math.max(-90, way * (from.x - to.x));
      const got = ledge.take(along + Math.min(0, start) - 7, along + Math.max(0, start) + 7, 1, Math.max(0.8, foot - to.y - 3));
      if (ledge.ground) {
        const ahead = along + way * 30;
        if (ledge.depthAt(ahead) < ledge.roomAt(ahead) * 1.15 + 4) ledge.heap(ahead, got * 0.35, 34);
        this.puff(to.x + way * 6, to.y - 4, Math.min(got * 0.2, 45), { speed: 60, vx: way * speed * 0.45, up: 1.6, spread: 9, grains: 4 });
        continue;
      }
      // The ball that is already on its way stays right in front of the hand.
      const near = this.balls.find(b => !b.held && !b.base && !b.rider && b.ledge === ledge && Math.abs(b.x - to.x - way * b.r * 0.5) < b.r * 0.5 + 16);
      if (near) near.vx = way * clamp(speed + (near.r * 0.9 - way * (near.x - to.x)) * 9, 0, 1000);
      if (got < 1) continue;
      this.puff(to.x + way * 6, Math.min(to.y, foot) - 4, got * 0.25, { speed: 50, vx: way * speed * 0.45, up: 1.6, spread: 7, grains: 2 });
      if (near) {
        if (near.r < LARGEST) this.grow(near, got * 0.75);
        continue;
      }
      this.sweeping.area += got * 0.75;
      const { area } = this.sweeping, r = radiusOf(area);
      if (r < SMALLEST) continue;
      this.sweeping.area = 0;
      const ball = this.addBall(to.x + way * (r + 3), ledge.topAt(clamp(along + way * r, 0, ledge.width)) - r * 0.6, r, { area, ledge, airborne: 0, swept: true });
      ball.vx = way * speed;
    }
  }

  // ---------------------------------------------------------------- weather and tricks

  /** A gust through everything, as if the page were a snow globe. */
  shake(force = 1) {
    const { random } = this;
    for (const b of [...this.balls]) {
      if (b.held) continue;
      if (b.base && random() < 0.75) this.unstick(b);
      if (b.base) continue;
      b.vx += (random() - 0.5) * 620 * force;
      b.vy -= (260 + random() * 320) * force;
      b.airborne = 0.1;
    }
    for (const ledge of this.ledges) {
      if (!ledge.active) continue;
      for (let at = 6 + random() * 10; at < ledge.width; at += 8 + random() * 14) {
        const top = ledge.topAt(at);
        const area = ledge.take(at - 13, at + 13, 0.35 + random() * 0.4, 0.5);
        this.puff(ledge.x + at, top, area, { speed: 120 * force, up: 1.5, spread: 8, grains: 2 + Math.round(random() * 2) });
      }
    }
  }

  /** Settles stacks and slopes, melts, and tidies up. Runs once per frame. */
  finish(dt) {
    for (const ledge of this.ledges) {
      // Without new snow everything comes to rest.
      const spill = ledge.settle(ledge.ground ? 0.003 : 0.012, this.amount > 0 ? 0 : ledge.rim);
      spill.forEach((area, side) => {
        const over = (ledge.over[side] += area);
        if (over < 9) return;
        ledge.over[side] = 0;
        this.puff(ledge.x + side * ledge.width + (side ? 2 : -2), ledge.y + ledge.corner * 0.7, over, { speed: 16, up: 0, grains: 2, spread: 3 });
      });
    }
    if (this.thaw > 0) this.melting(dt);
    for (const b of this.balls) {
      b.squash = ease(b.squash, 0, 11, dt);
      const top = b.base && !b.rider;
      const covered = b.rider || (!b.base && b.rolled > TAU * 1.5);
      if (top) b.rolled = 0;
      if (covered) b.dressed = ease(b.dressed, 0, 14, dt);
      else if (top) b.dressed = Math.min(1, b.dressed + dt * 2.2);
      if (covered && b.dressed < 0.02) {
        b.dressed = 0;
        b.outfit = null;
      }
    }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.y - b.r > this.height + 60 || b.x < -200 || b.x > this.width + 200) {
        if (b.rider) this.unstick(b.rider);
        if (b.base) this.unstick(b);
        this.balls.splice(i, 1);
      } else if (!b.held && !b.base && !b.placed && !b.swept && b.airborne > 0.03 && Math.hypot(b.vx, b.vy) > 260) {
        this.strike(b);
      }
    }
  }

  strike(b) {
    for (const t of this.targets) {
      const nearX = clamp(b.x, t.x, t.x + t.width), nearY = clamp(b.y, t.y, t.y + t.height);
      if (Math.hypot(b.x - nearX, b.y - nearY) > b.r) continue;
      this.emit('hit', { element: t.element, x: nearX, y: nearY, speed: Math.hypot(b.vx, b.vy), size: b.r });
      this.crumble(b, 210);
      return;
    }
  }

  melting(dt) {
    this.thaw = Math.max(0, this.thaw - dt);
    const { random } = this;
    for (const ledge of this.ledges) {
      const { posts } = ledge;
      let wet = 0;
      for (let i = 0; i < posts.length; i++) {
        const gone = Math.min(posts[i], (3.2 + posts[i] * 0.5) * dt);
        posts[i] -= gone;
        wet += gone;
      }
      if (!wet || ledge.ground) continue;
      if (ledge.active && random() < wet * 0.9 && this.powder.length < DUST) {
        this.powder.push({
          x: ledge.x + ledge.corner + random() * (ledge.width - ledge.corner * 2), y: ledge.y + 1,
          vx: 0, vy: 20, area: 0, size: 1 + random() * 0.9, age: 0, drip: true,
        });
      }
    }
    for (const b of [...this.balls]) {
      b.area *= Math.exp(-0.75 * dt);
      b.r = radiusOf(b.area);
      if (b.r < 4.5) {
        if (b.rider) this.unstick(b.rider);
        this.crumble(b, 20);
      }
    }
  }
}
