import test from 'node:test';
import assert from 'node:assert/strict';
import { mountProfile } from '../../site/profile/mount.js';

test('N1: a mount without options is refused', () => {
  assert.throws(() => mountProfile(null), TypeError);
});
