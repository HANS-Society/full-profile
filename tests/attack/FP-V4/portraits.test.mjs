import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { profile } from '../FP-V3/sample-motion.mjs';

test('the six sample portraits stay still while live portraits follow the motion preference', () => {
  for (const member of members) {
    for (const modal of [false, true]) {
      for (const reduced of [false, true]) {
        const { dialog, animation } = profile(member.name, modal, reduced);
        const picture = dialog.querySelector('.ppc-portrait').querySelector('img');
        assert.equal(animation(picture) !== 'none', modal && !reduced, member.name);
      }
    }
  }
});
