import test from 'node:test';
import assert from 'node:assert/strict';
import { agoWords } from '../../site/profile/words.js';

const NOW = Date.parse('2026-12-06T12:00:00.000Z');

test('W2: the table of agoWords', () => {
  assert.equal(agoWords('2026-12-06T11:59:30.000Z', NOW), 'just now');
  assert.equal(agoWords('2026-12-06T11:00:00.000Z', NOW), '1 h ago');
  assert.equal(agoWords('2026-12-01T12:00:00.000Z', NOW), '5 d ago');
  assert.equal(agoWords('2026-11-29T11:59:59.999Z', NOW), '29 Nov');
  assert.equal(agoWords('2025-12-30T00:00:00.000Z', NOW), '30 Dec 2025');
  assert.equal(agoWords('2026-12-07T00:00:00.000Z', NOW), 'just now');
});
