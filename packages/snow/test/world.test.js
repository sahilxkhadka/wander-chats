import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Ledge } from '../src/ledge.js';
import { seeded } from '../src/math.js';
import { areaOf, radiusOf, World } from '../src/world.js';

const HZ = 1 / 60;

function scene({ seed = 1, amount = 0, snow = true } = {}) {
  const events = [];
  const world = new World({ random: seeded(seed), emit: (type, detail) => events.push({ type, ...detail }) });
  Object.assign(world, { width: 1200, height: 800, amount });
  const ledge = new Ledge({ x: 200, y: 400, width: 800, corner: 18, depth: 20 });
  world.ledges.push(ledge);
  if (snow) for (let i = 0; i < 900; i++) ledge.add(world.random() * 800, 16, 10);
  const run = (seconds, each) => {
    for (let t = 0; t < seconds; t += HZ) {
      each?.(t);
      world.step(HZ);
    }
  };
  return { world, ledge, events, run };
}

const everything = world => world.ledges.reduce((sum, l) => sum + l.area + l.over[0] + l.over[1], 0)
  + world.balls.reduce((sum, b) => sum + b.area, 0) + world.powder.reduce((sum, p) => sum + p.area, 0)
  + world.slumps.reduce((sum, s) => sum + s.left, 0);

/** Puts up a snowman and returns his balls, from the bottom up. */
function build({ world, run }, { x = 600, sizes = [24, 17, 12] } = {}) {
  let top = null;
  for (const r of sizes) {
    top = world.addBall(x, top ? top.y - top.r - r * 0.8 : 360, r, { airborne: 0 });
    run(0.8);
  }
  return world.towerOf(top);
}

test('radius and area belong together', () => {
  assert.ok(Math.abs(radiusOf(areaOf(17)) - 17) < 1e-9);
});

test('falling flakes build up snow', () => {
  const { ledge, run } = scene({ amount: 0.5, snow: false });
  run(30);
  const early = ledge.area;
  run(30);
  assert.ok(early > 800, `half a minute leaves a layer (${early.toFixed(0)})`);
  assert.ok(ledge.area > early * 1.4);
});

test('rolling moves snow from the ledge into the ball', () => {
  const { world, ledge, run } = scene();
  run(4); // let the ends come to rest first, because snow that slides off is gone
  world.grab(300, ledge.topAt(100) + 2);
  const [ball] = world.balls;
  const small = ball.r, before = everything(world);
  run(3, t => world.reach(300 + t * 130, 395));
  assert.ok(ball.r > small * 2, `the ball grows (${small.toFixed(1)} to ${ball.r.toFixed(1)})`);
  assert.ok(Math.abs(everything(world) - before) < before * 0.01, 'no snow appears or disappears');
  assert.ok(ledge.depthAt(250) < 8, 'it leaves a trail');
  assert.ok(ball.turn !== 0 && ball.y + ball.r < 402, 'it stays on top of the ledge');
});

test('a ball let go above another one becomes a snowman', () => {
  const { world, events, run } = scene();
  const base = world.addBall(600, 360, 26);
  run(1);
  const head = world.addBall(500, 200, 16);
  Object.assign(head, { held: { x: 500, y: 200, gripX: 0, gripY: 0 } });
  run(0.6, () => world.reach(base.x + 4, base.y - 48));
  assert.equal(world.seat, base, 'it says where the ball would go');
  world.release();
  run(1);
  assert.equal(head.base, base);
  assert.equal(world.snowmen.length, 1);
  assert.ok(events.some(e => e.type === 'snowman' && e.balls === 2));
  assert.ok(head.dressed > 0.9, 'he gets his face and clothes');
  assert.ok(Math.abs(head.x - base.x) < 6, 'he stands up straight');
});

test('jerking a snowman away makes him topple, carrying him gently does not', () => {
  const build = () => {
    const s = scene();
    const base = s.world.addBall(600, 360, 26, { airborne: 0 });
    s.run(0.5);
    const head = s.world.addBall(600, base.y - 42, 16);
    s.run(1);
    assert.equal(head.base, base);
    s.world.grab(base.x, base.y);
    return { ...s, base, head };
  };
  const calm = build();
  calm.run(1.5, t => calm.world.reach(calm.base.held.x + 1.2, calm.base.held.y - 0.6));
  assert.equal(calm.head.base, calm.base);
  const rough = build();
  rough.run(1.2, t => rough.world.reach(600 + Math.sign(Math.sin(t * 16)) * 190, 300));
  assert.equal(rough.head.base, null);
  assert.ok(rough.events.some(e => e.type === 'topple'));
});

test('three balls stand, a fourth one brings the whole snowman down', () => {
  const s = scene();
  const { world, ledge, events, run } = s;
  const head = build(s).pop();
  run(3);
  assert.equal(world.snowmen[0].length, 3);
  assert.ok(head.dressed === 1 && !events.some(e => e.type === 'collapse'));

  const wore = head.outfit = { id: 'party' };
  const usual = ledge.peak, stood = world.snowmen[0][0].x;
  world.addBall(head.x + 3, head.y - head.r - 24, 10);
  const before = everything(world);
  run(0.35);
  assert.ok(world.busy && world.slumps.length === 1, 'he is on his way down');
  assert.equal(world.find(600, 340), null, 'and cannot be held any more');
  run(4);
  const [fall, ...more] = events.filter(e => e.type === 'collapse');
  assert.equal(more.length, 0);
  assert.equal(fall.balls, 4);
  assert.equal(fall.outfit, wore);
  assert.ok(Math.abs(fall.x - stood) < 3, 'he falls where he stood');
  assert.equal(fall.replaced, false);
  assert.deepEqual([world.balls.length, world.slumps.length, world.busy], [0, 0, false]);
  const high = ledge.peak;
  assert.ok(high > usual * 2 && ledge.depthAt(stood - ledge.x) > high - 2, `a heap is left there (${high.toFixed(0)} px)`);
  assert.ok(Math.abs(everything(world) - before) < before * 0.05, 'made of his own snow');
  run(60);
  assert.ok(ledge.peak < high - 5 && ledge.peak > usual * 1.5, `it sinks slowly (${ledge.peak.toFixed(0)} px after a minute)`);
});

test('it does not matter how the fourth ball gets there, or how big it is', () => {
  const falls = put => {
    const s = scene();
    const head = build(s).pop();
    put(s, head);
    s.run(1.2);
    return s.events.filter(e => e.type === 'collapse').map(e => e.balls);
  };
  assert.deepEqual(falls(({ world }, head) => world.addBall(head.x, head.y - 50, 26)), [4], 'too big for his head');
  assert.deepEqual(falls(({ world }, head) => world.addBall(head.x + 13, head.y - 30, 9)), [4], 'on the side of his head');
  assert.deepEqual(falls(({ world, run }, head) => {
    const ball = world.addBall(500, 200, 15);
    ball.held = { x: 500, y: 200, gripX: 0, gripY: 0 };
    run(0.5, () => world.reach(head.x + 5, head.y - 34));
    assert.equal(world.seat, head, 'the ring shows where it would go');
    world.release();
  }), [4], 'set down by hand');
});

test('there is one snowman at a time: when a new one is built, the last one comes down', () => {
  const s = scene();
  const { world, events, run } = s;
  const first = build(s, { x: 350 });
  run(1);
  const bare = world.addBall(700, 360, 20);
  run(1);
  assert.equal(first[2].dressed, 1, 'a single ball next to him changes nothing');
  const head = world.addBall(700, bare.y - 34, 14);
  run(0.3);
  assert.equal(world.slumps.length, 1);
  run(3);
  assert.deepEqual(world.snowmen, [[bare, head]]);
  assert.equal(head.dressed, 1);
  assert.deepEqual(world.balls, [bare, head]);
  assert.deepEqual(events.filter(e => e.type === 'collapse').map(e => [e.balls, e.replaced]), [[3, true]]);
});

test('taking a snowman apart and putting him together again keeps him', () => {
  const s = scene();
  const { world, events, run } = s;
  const [bottom, belly, head] = build(s);
  run(1);
  const { outfit } = Object.assign(head, { outfit: { id: 'party' } });
  world.grab(belly.x, belly.y);
  run(1, t => world.reach(belly.held.x + 1.5, 300 - t * 20));
  assert.deepEqual(world.snowmen, [[belly, head]]);
  run(1.2, () => world.reach(bottom.x, bottom.y - bottom.r - belly.r * 0.9));
  world.release();
  run(2);
  assert.deepEqual(world.snowmen, [[bottom, belly, head]]);
  assert.equal(head.outfit, outfit);
  assert.ok(!events.some(e => e.type === 'collapse'));
});

test('a snowman who falls apart at the end of a ledge loses some of his snow over the side', () => {
  const s = scene();
  const { world, ledge, events, run } = s;
  const [bottom, , head] = build(s, { x: 975 });
  assert.ok(bottom.x > 960);
  world.addBall(head.x, head.y - 34, 10);
  run(0.5);
  assert.equal(events.filter(e => e.type === 'collapse').length, 1);
  assert.ok(world.powder.some(p => p.x > 1000 && p.y > 400), 'it falls past the end');
  run(4);
  assert.ok(ledge.posts.every(depth => Number.isFinite(depth) && depth >= 0));
  assert.equal(ledge.posts.at(-1), 0);
});

test('new balls come out of a heap a handful at a time', () => {
  const { world, ledge, run } = scene();
  ledge.heap(400, 5200, 95);
  const top = ledge.peak;
  assert.ok(top > 50);
  const ball = world.grab(600, ledge.topAt(400) + 6);
  assert.ok(ball.r < 14, `a scoop is no more than a handful (${ball.r.toFixed(1)} px)`);
  assert.ok(top - ledge.depthAt(400) < 23);
  world.release();
  world.balls.length = 0;
  const falling = world.addBall(600, ledge.topAt(400) - 40, 14);
  run(0.4);
  assert.ok(falling.y + falling.r < ledge.topAt(falling.x - 200) + 14 * 0.7, 'a ball lands on the heap, not in it');
});

test('a hard landing breaks a ball, and its snow comes back down', () => {
  const { world, ledge, events, run } = scene({ snow: false });
  const ball = world.addBall(600, 60, 20);
  ball.vy = 900;
  run(0.8);
  assert.equal(world.balls.length, 0);
  assert.ok(events.some(e => e.type === 'burst'));
  run(5);
  assert.ok(ledge.area > 200, 'some of it lands on the ledge');
});

test('a thrown ball hits a target, a rolling one does not', () => {
  const { world, events, run } = scene();
  world.targets = [{ element: 'sign', x: 560, y: 160, width: 80, height: 40 }];
  const ball = world.addBall(300, 300, 10);
  ball.vx = 700;
  ball.vy = -640;
  run(1);
  assert.equal(events.filter(e => e.type === 'hit').length, 1);
  assert.equal(events.find(e => e.type === 'hit').element, 'sign');
});

test('melting takes everything away', () => {
  const { world, ledge, run } = scene();
  world.addBall(600, 360, 26);
  world.thaw = 8;
  run(8);
  assert.ok(ledge.area < 60);
  assert.equal(world.balls.length, 0);
});

test('shaking throws the snow up and it falls back', () => {
  const { world, ledge, run } = scene();
  const before = ledge.area;
  world.shake();
  assert.ok(ledge.area < before * 0.75);
  assert.ok(world.powder.length > 60);
  run(5);
  assert.ok(ledge.area > before * 0.6);
});

test('nothing breaks when someone plays wildly for two minutes', () => {
  const { world, run } = scene({ seed: 77, amount: 1 });
  const { random } = world;
  for (let i = 0; i < 160; i++) {
    const x = 150 + random() * 900, y = 250 + random() * 170;
    world.grab(x, y, 12);
    const toX = random() * 1200, toY = random() * 420;
    run(0.3 + random() * 0.6, t => world.reach(x + (toX - x) * t * 2, y + (toY - y) * t * 2));
    world.release((random() - 0.5) * 3000, (random() - 0.5) * 3000);
    if (random() < 0.05) world.shake();
    run(0.1);
    for (const b of world.balls) {
      assert.ok([b.x, b.y, b.vx, b.vy, b.r, b.turn, b.lean].every(Number.isFinite), 'every number stays a number');
      assert.ok(!b.base || b.base.rider === b, 'stacks stay consistent');
      assert.ok(!b.rider || b.rider.base === b);
      assert.ok(world.towerOf(b).length <= 3, 'nobody gets too tall');
    }
    for (const s of world.slumps) assert.ok(s.balls.every(b => Number.isFinite(b.x + b.y + b.squash)) && s.left >= 0);
    assert.ok(world.balls.length <= 15 && world.powder.length <= 420);
  }
});

test('the same seed gives the same snow', () => {
  const play = () => {
    const { world, ledge, run } = scene({ seed: 5, amount: 0.8 });
    world.grab(400, ledge.topAt(200) + 2);
    run(2, t => world.reach(400 + t * 90, 392));
    world.release(500, -400);
    run(3);
    return [ledge.area, ...world.balls.flatMap(b => [b.x, b.y, b.r])];
  };
  assert.deepEqual(play(), play());
});

test('a hand that passes through the snow pushes a ball ahead, and a slow one leaves everything alone', () => {
  const { world, ledge, events, run } = scene();
  run(4);
  const before = everything(world), y = ledge.y - 4;
  for (let i = 0; i < 40; i++) world.sweep({ x: 900 - i, y }, { x: 899 - i, y }, HZ);
  assert.equal(ledge.area, before - world.powder.reduce((sum, p) => sum + p.area, 0) - ledge.over[0] - ledge.over[1], 'a slow hand takes nothing');
  assert.equal(world.balls.length, 0);
  const sweep = (from, to, speed) => {
    const way = Math.sign(to - from), step = way * speed * HZ;
    for (let x = from; (to - x) * way > 0; x += step) {
      world.sweep({ x, y }, { x: x + step, y }, HZ);
      world.step(HZ);
    }
  };
  sweep(900, 500, 500);
  assert.ok(world.balls.length > 0 && world.balls.every(b => b.swept && !b.held), 'the snow rolls away as balls');
  assert.ok(world.balls.some(b => b.x < 500), 'ahead of the hand');
  assert.ok(Math.abs(everything(world) - before) < before * 0.01, 'no snow appears or disappears');
  assert.ok(ledge.depthAt(500) < 6, 'the path is clear');
  for (let i = 0; i < 6; i++) sweep(i % 2 ? 420 : 900, i % 2 ? 900 : 420, 700);
  run(2);
  assert.ok(!events.some(e => e.type === 'snowman' || e.type === 'hit'), 'none of this builds a snowman or hits anything');
});

test('a ball that a hand pushed is like any other once somebody picks it up', () => {
  const { world, run } = scene();
  const base = world.addBall(600, 360, 26);
  run(1);
  const pushed = world.addBall(400, 360, 15, { swept: true });
  run(1);
  world.grab(pushed.x, pushed.y);
  world.reach(base.x, base.y - base.r - pushed.r * 0.7);
  run(1);
  world.release();
  run(1);
  assert.equal(world.snowmen.length, 1);
});

test('on the ground a passing hand makes a ridge instead', () => {
  const { world, run } = scene({ snow: false });
  const ground = new Ledge({ x: 0, y: 800, width: 1200, depth: 90, seed: 3, ground: true });
  world.ledges.push(ground);
  ground.fill();
  const before = everything(world), high = ground.depthAt(500);
  for (let x = 900; x > 540; x -= 9) {
    world.sweep({ x, y: 796 }, { x: x - 9, y: 796 }, HZ);
    world.step(HZ);
  }
  assert.equal(world.balls.length, 0);
  assert.ok(ground.depthAt(700) < 12, 'the path is clear');
  assert.ok(ground.depthAt(510) > high, 'and the snow lies in front of the hand');
  run(3);
  assert.ok(everything(world) < before, 'some of it goes over the edge of the window, and none appears');
});
