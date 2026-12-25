import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAP, Ledge } from '../src/ledge.js';
import { seeded } from '../src/math.js';

const near = (a, b, slack, message) => assert.ok(Math.abs(a - b) <= slack, `${message ?? 'values differ'}: ${a} and ${b}`);

test('snow that lands is kept, and only what does not fit comes back', () => {
  const ledge = new Ledge({ width: 400, depth: 20 });
  const left = ledge.add(200, 100);
  near(ledge.area + left, 100, 0.01);
  let extra = 0;
  for (let i = 0; i < 500; i++) extra += ledge.add(200, 100);
  assert.ok(extra > 0, 'a full spot refuses more snow');
  assert.ok(Math.max(...ledge.posts) <= 20.001, 'snow never gets deeper than allowed');
});

test('a heap may be higher than the usual snow, and what is too wide goes over the end', () => {
  const ledge = new Ledge({ width: 400, depth: 20 });
  assert.equal(ledge.heap(200, 3000, 80), 0);
  near(ledge.area, 3000, 0.1);
  assert.ok(ledge.peak > 30 && ledge.depthAt(200) === ledge.peak);
  assert.equal(ledge.depthAt(100), 0);
  near(ledge.leftAt(200, 1), ledge.peak - 22, 0.01, 'only the top comes off at once');
  assert.equal(ledge.leftAt(100, 1), 1);
  const over = ledge.heap(390, 3000, 80);
  assert.ok(over > 1000);
  near(ledge.area + over, 6000, 0.1);
});

test('taking snow returns exactly what is gone', () => {
  const ledge = new Ledge({ width: 400, depth: 20 });
  const random = seeded(2);
  for (let i = 0; i < 400; i++) ledge.add(random() * 400, 12);
  const before = ledge.area;
  const got = ledge.take(100, 180, 0.6, 1);
  near(before - ledge.area, got, 0.05);
  assert.ok(got > 0);
});

test('settling moves snow around without losing any', () => {
  const ledge = new Ledge({ width: 600, depth: 30, corner: 18 });
  for (let i = 0; i < 40; i++) ledge.add(300, 60, 8);
  const before = ledge.area;
  let spilled = 0;
  for (let i = 0; i < 400; i++) spilled += ledge.settle().reduce((a, b) => a + b, 0);
  near(ledge.area + spilled, before, 0.5);
  let steepest = 0;
  for (let i = 0; i < ledge.posts.length - 1; i++) steepest = Math.max(steepest, Math.abs(ledge.posts[i] - ledge.posts[i + 1]) / GAP);
  assert.ok(steepest < 1.45, `slopes come to rest (steepest is ${steepest.toFixed(2)})`);
});

test('snow thins out towards both ends and follows a rounded corner', () => {
  const ledge = new Ledge({ width: 300, depth: 20, corner: 16 });
  assert.equal(ledge.roomAt(0), 0);
  assert.ok(ledge.roomAt(6) < ledge.roomAt(60));
  assert.equal(ledge.fallAt(150), 0);
  assert.equal(ledge.fallAt(0), 16);
});

test('a ledge that changes width keeps its drifts in proportion', () => {
  const ledge = new Ledge({ width: 400, depth: 20 });
  for (let i = 0; i < 30; i++) ledge.add(100, 20);
  const depth = ledge.depthAt(100);
  ledge.resize(200);
  near(ledge.depthAt(50), depth, 1.6);
});

test('the ground is hilly, has no ends to fall over, and keeps its paths when it gets deeper', () => {
  const ground = new Ledge({ width: 1200, depth: 90, seed: 3, ground: true });
  ground.fill();
  assert.ok(ground.depthAt(0) > ground.depthAt(600) * 1.3, 'the middle is a valley');
  assert.ok(Math.min(...ground.posts) > 20 && Math.max(...ground.posts) < 110);
  const before = ground.area;
  for (let i = 0; i < 100; i++) assert.deepEqual(ground.settle(0.01), [0, 0]);
  near(ground.area, before, before * 0.001);
  ground.take(300, 420, 1, 2);
  const [path, hill] = [ground.depthAt(360), ground.depthAt(700)];
  ground.scale(1.5);
  near(ground.depthAt(360), path * 1.5, 0.01);
  near(ground.depthAt(700), hill * 1.5, 0.01);
});
