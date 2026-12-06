import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE_MS, COUNT_MS, GROW_MS, PHONE_BELOW, countAt, flip, layoutFor } from '../../site/profile/flip.js';

// SPEC.md section 6, G1 to G6.
const box = (left, top, width, height) => ({ left, top, width, height });
const PASSPORT = box(96, 64, 363, 560);

test('G3: the table', () => {
  assert.deepEqual(flip(box(900, 200, 264, 400), PASSPORT), { x: 755, y: 56, s: 0.7273 });
  assert.deepEqual(flip(box(40, 300, 120, 24), PASSPORT), { x: -177, y: -32, s: 0.3306 });
  assert.deepEqual(flip(box(100, 100, 2, 2), box(0, 0, 1000, 1000)), { x: -399, y: -399, s: 0.01 });
  assert.equal(flip(box(0, 0, 0, 40), PASSPORT), null);
  assert.equal(flip(null, PASSPORT), null);
});

test('G3: rounding, -0, and the largest scale', () => {
  assert.deepEqual(flip(box(95.6, 64.4, 363, 560), PASSPORT), { x: 0, y: 0, s: 1 });
  assert.ok(Object.is(flip(box(95.6, 64.4, 363, 560), PASSPORT).x, 0), 'a -0 becomes 0');
  assert.deepEqual(flip(box(0, 0, 2000, 900), box(10, 10, 100, 100)), { x: 940, y: 390, s: 4 });
  assert.equal(flip(box(5, 5, 30, 0), PASSPORT), null);
});

test('G2: types first, then values', () => {
  assert.throws(() => flip(undefined, PASSPORT), TypeError);
  assert.throws(() => flip({ left: 0, top: 0, width: 10 }, PASSPORT), TypeError);
  assert.throws(() => flip(box(0, 0, '10', 10), PASSPORT), TypeError);
  assert.throws(() => flip(box(0, 0, 10, 10), null), TypeError);
  assert.throws(() => flip(box(0, 0, 10, Number.POSITIVE_INFINITY), PASSPORT), TypeError);
  assert.throws(() => flip(box(0, 0, -1, 10), PASSPORT), RangeError);
  assert.throws(() => flip(box(0, 0, 10, 10), box(0, 0, 0, 10)), RangeError);
  assert.throws(() => flip(box(0, 0, -1, 10), box(0, 0, 10, '10')), TypeError, 'every type before any value');
});

test('G4: pure', () => {
  const from = box(900, 200, 264, 400);
  const to = { ...PASSPORT, extra: { kept: true } };
  const copy = structuredClone([from, to]);
  flip(from, to);
  assert.deepEqual([from, to], copy);
});

test('G5: the count-up', () => {
  const rows = [[64, 0, 0], [64, 450, 56], [1000, 300, 704], [64, 900, 64], [64, 5000, 64], [7, -20, 0]];
  for (const [target, ms, answer] of rows) assert.equal(countAt(target, ms), answer, `countAt(${target}, ${ms})`);
  assert.equal(countAt(0, 300), 0);
  assert.equal(countAt(99999, 899), 99999);
  assert.equal(countAt(24892, 100), 7410);
});

test('G5: types first, then values', () => {
  assert.throws(() => countAt('64', 0), TypeError);
  assert.throws(() => countAt(64, Number.NaN), TypeError);
  assert.throws(() => countAt(-1, 0), RangeError);
  assert.throws(() => countAt(1.5, 0), RangeError);
  assert.throws(() => countAt(-1, '0'), TypeError);
});

test('G1, G6: the numbers of the motion, and the layout', () => {
  assert.equal(layoutFor(719), 'sheet');
  assert.equal(layoutFor(720), 'split');
  assert.equal(layoutFor(0), 'sheet');
  assert.equal(layoutFor(1440), 'split');
  assert.equal(layoutFor(719.5), 'sheet');
  assert.throws(() => layoutFor('720'), TypeError);
  assert.throws(() => layoutFor(Number.POSITIVE_INFINITY), TypeError);
  assert.throws(() => layoutFor(-1), RangeError);
  assert.deepEqual([GROW_MS, CLOSE_MS, COUNT_MS, PHONE_BELOW], [420, 300, 900, 720]);
});
