// Turns the world into a picture, once per frame.

import { clamp, ease, smooth, TAU } from './math.js';
import { paintBall, paintDrift, paletteOf } from './snow.js';
import { belongings, paintSlump, paintSnowman } from './snowman.js';

export class Painter {
  constructor({ palette = 'moon', random = Math.random } = {}) {
    this.random = random;
    this.lives = new WeakMap();
    this.scale = 1;
    /** Hats and other things that came off someone and are falling or lying around. */
    this.lost = [];
    this.setPalette(palette);
  }

  setPalette(palette) {
    this.colors = paletteOf(palette);
    // A white flake cannot be seen on a light page, so there it has the color of the outline.
    this.flake = this.colors.edge ?? this.colors.snow;
  }

  /** Small white dots. The far ones are fainter, and each group is drawn in one go. */
  flakes(ctx, world) {
    ctx.fillStyle = this.flake;
    for (const [from, to, alpha] of [[0, 0.25, 0.4], [0.25, 0.6, 0.6], [0.6, 2, 0.85]]) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (const { x, y, near, size } of world.flakes) {
        if (near < from || near >= to) continue;
        ctx.moveTo(x + size, y);
        ctx.arc(x, y, size, 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  powder(ctx, world) {
    for (const wet of [false, true]) {
      ctx.fillStyle = wet ? '#a9c6e8' : this.flake;
      ctx.beginPath();
      for (const p of world.powder) {
        if (p.drip !== wet) continue;
        const w = p.size * (wet ? 0.7 : 1) * clamp((5 - p.age) * 1.5), h = wet ? w * (1.4 + Math.min(3.4, p.vy / 110)) : w;
        ctx.moveTo(p.x + w, p.y);
        ctx.ellipse(p.x, p.y, w, h, 0, 0, TAU);
      }
      ctx.fill();
    }
  }

  /** What a snowman is up to: where he looks, whether he blinks, waves or sleeps. */
  liveOf(top, world, dt, watch) {
    let life = this.lives.get(top);
    if (!life) {
      life = { lookX: this.random() < 0.5 ? -0.6 : 0.6, lookY: 0, blink: 0, blinkIn: 1 + this.random() * 3, wave: 0, waving: 0, sway: 0, raise: 0, bored: 0 };
      this.lives.set(top, life);
    }
    if (!dt) return life;
    const { x, y } = watch ?? { x: top.x + 60, y: top.y };
    const far = Math.hypot(x - top.x, y - top.y) || 1;
    const reach = Math.min(1, far / 160);
    let goalX = ((x - top.x) / far) * reach;
    const goalY = ((y - top.y) / far) * reach;
    // Straight ahead is the one direction in which a carrot is hard to see.
    if (Math.abs(goalX) < 0.4) goalX = 0.4 * (Math.abs(goalX) > 0.05 ? Math.sign(goalX) : Math.sign(life.lookX) || 1);
    life.lookX = ease(life.lookX, goalX, 7, dt);
    life.lookY = ease(life.lookY, clamp(goalY, -0.9, 0.9), 7, dt);
    life.bored = watch?.moving ? 0 : life.bored + dt;
    life.blinkIn -= dt;
    if (life.blinkIn < 0) life.blinkIn = 1.6 + this.random() * 4;
    life.blink = life.blinkIn < 0.13 ? Math.sin((life.blinkIn / 0.13) * Math.PI) : 0;
    const speed = Math.hypot(top.vx, top.vy);
    const upset = top.airborne > 0.12 || speed > 500 || (top.held && !top.base);
    life.waving = Math.max(0, life.waving - dt);
    life.wave = ease(life.wave, life.waving > 0 ? 0.75 + Math.sin(life.waving * 13) * 0.38 : 0, 14, dt);
    life.raise = ease(life.raise, upset ? 0.9 : 0, 12, dt);
    life.sway = ease(life.sway, clamp(-top.vx * 0.0016 - world.breeze * 0.0012, -0.7, 0.7) + Math.sin(world.time * 1.7) * 0.03, 8, dt);
    life.mood = upset ? 'oh' : life.bored > 45 ? 'asleep' : 'glad';
    return life;
  }

  stacks(ctx, world, dt, watch, resting) {
    for (const ball of world.balls) {
      if (ball.base) continue;
      const lying = ball.airborne < 0.05;
      if (lying !== resting) continue;
      const tower = world.towerOf(ball);
      const top = tower[tower.length - 1];
      if (tower.length === 1 && !(top.dressed > 0)) {
        paintBall(ctx, ball, this.colors);
      } else {
        const life = this.liveOf(top, world, dt, watch);
        paintSnowman(ctx, tower, life, this);
        if (life.mood === 'asleep') this.snore(ctx, top, world.time);
      }
    }
  }

  snore(ctx, top, time) {
    ctx.save();
    ctx.fillStyle = this.colors.edge ?? this.colors.shade;
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.35 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8;
      ctx.font = `600 ${top.r * (0.35 + t * 0.4)}px ui-rounded, system-ui, sans-serif`;
      ctx.fillText('z', top.x + top.r * (0.9 + t * 0.7) + Math.sin(t * 6) * 3, top.y - top.r * (0.7 + t * 1.6));
    }
    ctx.restore();
  }

  /** Snowmen that are coming down. */
  slumps(ctx, world) {
    for (const { ledge, balls } of world.slumps) {
      if (!ledge.active) continue;
      ctx.save();
      ctx.translate(ledge.x, ledge.y);
      paintSlump(ctx, balls, ball => ({ lookX: 0.5, lookY: 0, ...this.lives.get(ball) }), this);
      ctx.restore();
    }
  }

  /** A whole stack came down, and everyone in it loses what he had on. */
  scatter({ ledge, balls }) {
    balls.forEach((ball, i) => {
      if (ball.dressed > 0.5) this.undress(ball, { body: balls[i - 1], from: ledge });
    });
  }

  /**
   * Things fly off a snowman: all of them, or `only` the hat. They land in the snow, lie there for a while and sink in.
   * Positions are measured from `from`.
   */
  undress(head, { body = null, from = { x: 0, y: 0 }, only = null } = {}) {
    const { random } = this;
    const push = Math.sqrt(head.r / 13);
    for (const { ball, size, ...thing } of belongings(head, body, this.lives.get(head) ?? {}, this.scale)) {
      const { name, side, x, y, turn } = thing;
      if (only && name !== only) continue;
      const [vx, vy, spin] = {
        hat: [10 + random() * 22, -200, 0.6 + random()],
        scarf: [30 + random() * 25, -80, random()],
        carrot: [55 + random() * 30, -170, 9],
        twig: [48 + random() * 26, -150 - random() * 40, 5],
      }[name];
      this.lost.push({
        ...thing, size: size ?? ball.r / 100, x: from.x + ball.x + (x * ball.r) / 100, y: from.y + ball.y + (y * ball.r) / 100,
        vx: vx * side * push, vy: vy * push, spin: spin * side,
        // The arms stay behind the snow, so that they stick out of it.
        behind: name === 'twig', rest: name === 'twig' ? side * (-0.7 - random() * 0.4) : turn,
        stay: only ? 5 : 9, age: 0, lying: 0, ledge: null,
      });
    }
    this.lost.splice(0, this.lost.length - 18);
  }

  moveLost(world, dt) {
    this.lost = this.lost.filter(p => p.age < p.stay + 1 && p.y < world.height + 80);
    for (const p of this.lost) {
      p.age += dt;
      const foot = p.foot * p.size;
      if (!p.ledge) {
        const before = p.y + foot;
        p.vy += 900 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        const ledge = p.vy > 0 && (world.landing(p.x, before, p.y + foot) ?? world.inSnow(p.x, p.y + foot));
        if (ledge) Object.assign(p, { ledge, along: p.x - ledge.x });
      }
      const { ledge, along } = p;
      if (!ledge) continue;
      if (!ledge.active || !world.ledges.includes(ledge)) {
        Object.assign(p, { ledge: null, vx: 0, vy: 0 });
        continue;
      }
      // It lies on whatever is under it, also while that grows, slides or moves.
      p.lying += dt;
      p.x = ledge.x + along;
      p.y = ledge.topAt(along) - foot;
      const slope = Math.atan((ledge.topAt(along + 6) - ledge.topAt(along - 6)) / 12);
      const wobble = Math.sin(p.lying * 26) * Math.exp(-p.lying * 7) * 0.35;
      p.turn = ease(p.turn, p.rest + (p.behind ? 0 : slope) + wobble, 14, dt);
    }
  }

  drawLost(ctx, behind) {
    for (const p of this.lost) {
      if (p.behind !== behind) continue;
      const left = p.size * (1 - smooth(clamp(p.age - p.stay)));
      if (!left) continue;
      ctx.save();
      ctx.translate(p.x, p.y + p.foot * (p.size - left));
      ctx.rotate(p.turn);
      ctx.scale(left, left);
      p.draw(ctx, clamp(p.age * 3));
      ctx.restore();
    }
  }

  /** A dotted ring on the ball that a held one would land on. */
  invite(ctx, world) {
    const { seat, heldOne } = world;
    if (!seat || !heldOne) return;
    const y = seat.y - seat.r * 0.92 - heldOne.r * 0.8;
    ctx.save();
    ctx.strokeStyle = this.flake;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([2, 5]);
    ctx.lineCap = 'round';
    ctx.lineDashOffset = -world.time * 14;
    ctx.beginPath();
    ctx.arc(seat.x, y, heldOne.r + 2.5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws everything except the flakes, which may live on a sheet of their own behind the page.
   */
  frame(ctx, world, dt, watch) {
    this.stacks(ctx, world, dt, watch, true);
    this.slumps(ctx, world);
    this.moveLost(world, dt);
    this.drawLost(ctx, true);
    for (const ledge of world.ledges) {
      if (!ledge.active) continue;
      if (ledge.window) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ledge.window.x, ledge.window.y, ledge.window.width, ledge.window.height);
        ctx.clip();
        paintDrift(ctx, ledge, this.colors);
        ctx.restore();
      } else {
        paintDrift(ctx, ledge, this.colors);
      }
    }
    this.drawLost(ctx, false);
    this.invite(ctx, world);
    this.stacks(ctx, world, dt, watch, false);
    this.powder(ctx, world);
  }
}
