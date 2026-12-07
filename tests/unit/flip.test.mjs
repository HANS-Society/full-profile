import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE_MS, COUNT_MS, GROW_MS, PHONE_BELOW, countAt, flip, layoutFor } from '../../site/profile/flip.js';

// FP-4's own tests of SPEC.md G1 to G6.
const box = (left, top, width, height) => ({ left, top, width, height });
const TO = box(96, 64, 363, 560);

test('G1: the four numbers', () => {
  assert.deepEqual([GROW_MS, CLOSE_MS, COUNT_MS, PHONE_BELOW], [420, 300, 900, 720]);
});

test('G3: centre to centre, rounded, with no -0', () => {
  assert.deepEqual(flip(box(900, 200, 264, 400), TO), { x: 755, y: 56, s: 0.7273 });
  assert.deepEqual(flip(box(40, 300, 120, 24), TO), { x: -177, y: -32, s: 0.3306 });
  assert.deepEqual(flip(box(100, 100, 2, 2), box(0, 0, 1000, 1000)), { x: -399, y: -399, s: 0.01 });
  const here = flip(box(96, 64, 363, 560), TO);
  assert.deepEqual(here, { x: 0, y: 0, s: 1 });
  assert.ok(Object.is(here.x, 0) && Object.is(here.y, 0));
  const half = flip(box(-0.5, -0.5, 10, 10), box(0, 0, 10, 10));
  assert.ok(Object.is(half.x, 0) && Object.is(half.y, 0), 'Math.round(-0.5) is -0, written 0');
  assert.deepEqual(flip(box(0, 0, 10, 10), box(1.5, 2.5, 10, 10)), { x: -1, y: -2, s: 1 });
});

test('G3: the scale to four places, held between 0.01 and 4', () => {
  const s = (width) => flip(box(0, 0, width, 10), box(0, 0, 100, 10)).s;
  assert.equal(s(33.333), 0.3333);
  assert.equal(s(66.666), 0.6667);
  assert.equal(s(1), 0.01);
  assert.equal(s(0.5), 0.01);
  assert.equal(s(400), 4);
  assert.equal(s(5000), 4);
  assert.equal(s(100), 1);
});

test('G3: nothing to grow from', () => {
  assert.equal(flip(null, TO), null);
  assert.equal(flip(box(10, 10, 0, 40), TO), null);
  assert.equal(flip(box(10, 10, 40, 0), TO), null);
  assert.equal(flip(box(10, 10, 0, 0), TO), null);
});

test('G2: the types of both boxes, then the values', () => {
  for (const from of [undefined, [], 'box', box(0, 0, '1', 1), box(0, Number.NaN, 1, 1), { left: 0, top: 0,
    width: 1 }]) {
    assert.throws(() => flip(from, TO), TypeError, JSON.stringify(from));
  }
  for (const to of [null, undefined, box(0, 0, 1, Number.POSITIVE_INFINITY), { left: 0, top: 0, height: 1 }]) {
    assert.throws(() => flip(box(0, 0, 1, 1), to), TypeError, JSON.stringify(to));
  }
  assert.throws(() => flip(box(0, 0, -1, 1), TO), RangeError);
  assert.throws(() => flip(box(0, 0, 1, -1), TO), RangeError);
  assert.throws(() => flip(box(0, 0, 1, 1), box(0, 0, 0, 1)), RangeError);
  assert.throws(() => flip(box(0, 0, 1, 1), box(0, 0, 1, 0)), RangeError);
  assert.throws(() => flip(null, box(0, 0, -5, 1)), RangeError);
  assert.throws(() => flip(box(0, 0, -1, 1), null), TypeError, 'both types before any value');
  assert.throws(() => flip(box(0, 0, -1, 1), box(0, 0, 0, 0)), RangeError);
  assert.equal(flip(box(-50, -50, 10, 10), box(-10, -10, 10, 10)).x, -40, 'negative places are fine');
});

test('G4: pure, and a new answer', () => {
  const from = box(900, 200, 264, 400);
  const to = { ...TO, extra: { a: 1 } };
  const before = structuredClone([from, to]);
  const a = flip(from, to);
  assert.deepEqual([from, to], before);
  assert.notEqual(flip(from, to), a);
  assert.deepEqual(flip(from, to), a);
  assert.deepEqual(Object.keys(a).sort(), ['s', 'x', 'y']);
});

test('G5: the count-up, slowing to a stop', () => {
  const p = (target, ms) => Math.round(target * (1 - (1 - ms / COUNT_MS) ** 3));
  for (const ms of [1, 100, 300, 450, 600, 899]) assert.equal(countAt(1000, ms), p(1000, ms), String(ms));
  assert.equal(countAt(64, 0), 0);
  assert.equal(countAt(64, -1e9), 0);
  assert.equal(countAt(64, 900), 64);
  assert.equal(countAt(64, 1e9), 64);
  assert.equal(countAt(0, 450), 0);
  assert.equal(countAt(Number.MAX_SAFE_INTEGER, 900), Number.MAX_SAFE_INTEGER);
  let last = -1;
  for (let ms = 0; ms <= 900; ms += 15) {
    const shown = countAt(99999, ms);
    assert.ok(shown >= last && shown <= 99999, `${ms}: ${shown}`);
    last = shown;
  }
});

test('G5: both types, then the target', () => {
  for (const [target, ms] of [['1', 0], [1, '0'], [Number.NaN, 0], [1, Number.POSITIVE_INFINITY], [null, 0]]) {
    assert.throws(() => countAt(target, ms), TypeError, `${target} ${ms}`);
  }
  for (const target of [-1, 1.5, 2 ** 53]) assert.throws(() => countAt(target, 0), RangeError, String(target));
  assert.throws(() => countAt(-1, '0'), TypeError, 'the type of ms before the value of target');
});

test('G6: the layout, at the edge', () => {
  assert.equal(layoutFor(0), 'sheet');
  assert.equal(layoutFor(320), 'sheet');
  assert.equal(layoutFor(719), 'sheet');
  assert.equal(layoutFor(719.99), 'sheet');
  assert.equal(layoutFor(720), 'split');
  assert.equal(layoutFor(4000), 'split');
  for (const width of ['720', null, undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => layoutFor(width), TypeError, String(width));
  }
  assert.throws(() => layoutFor(-1), RangeError);
  assert.throws(() => layoutFor(-0.5), RangeError);
});
