import assert from 'node:assert/strict';
import test from 'node:test';
import { profileOf } from '../../../site/data/profiles.js';
import { profileWords } from '../../../site/profile/words.js';

// SPEC.md section 2, R3 and R4: the edges of the profile record, with mira's record (R6) as the base.
const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const mira = () => profileOf('mira', NOW);
const words = (record) => profileWords(record, { now: NOW });
const agent = (name) => ({ ...mira(), agents: { first: { name, percent: 100 }, second: null } });
const feedOf = (items, more = 0) => ({ ...mira(), feed: { items, more } });
const item = (n, line = 'Did a thing') => ({ id: `mira:${n}`, at: '2026-12-06T07:00:00.000Z', area: 'Factory', line });

test('R4.5: an agent name of 40 characters is taken, one of 41 is a RangeError', () => {
  assert.doesNotThrow(() => words(agent('a'.repeat(40))));
  assert.throws(() => words(agent('a'.repeat(41))), RangeError);
});

test('R4.5: an agent name with two spaces in a row, or a space first or last, is a RangeError', () => {
  assert.doesNotThrow(() => words(agent('a b')));
  assert.throws(() => words(agent('a  b')), RangeError);
  assert.throws(() => words(agent(' ab')), RangeError);
  assert.throws(() => words(agent('ab ')), RangeError);
});

test('R4.8: a line of 160 code points is taken, 161 is a RangeError; astral characters count as one', () => {
  assert.doesNotThrow(() => words(feedOf([item(0, 'x'.repeat(160))])));
  assert.doesNotThrow(() => words(feedOf([item(0, '\u{1F600}'.repeat(160))])));
  assert.throws(() => words(feedOf([item(0, 'x'.repeat(161))])), RangeError);
});

test('R4.8: more is 0 unless there are 20 items', () => {
  const twenty = Array.from({ length: 20 }, (_, n) => item(String(n).padStart(2, '0')));
  assert.doesNotThrow(() => words(feedOf(twenty, 5)));
  assert.throws(() => words(feedOf(twenty.slice(0, 19), 1)), RangeError);
  assert.throws(() => words(feedOf([...twenty, item(20)])), RangeError);
});

test('R3 before R4: a type error later in the record wins over a value error earlier in it', () => {
  const record = { ...mira(), facts: { ...mira().facts, tasks: -1 }, feed: { items: 'no', more: 0 } };
  assert.throws(() => words(record), TypeError);
});
