import assert from 'node:assert/strict';
import test from 'node:test';
import { profile } from './sample-motion.mjs';

test('W12: the portrait on the static sample stays still, in the ready, loading and failed examples', () => {
  for (const name of ['ada', 'kenji_m', 'zed']) {
    const { dialog, animation } = profile(name, false);
    const picture = dialog.querySelector('.ppc-portrait').querySelector('img');
    assert.equal(animation(picture), 'none', 'the static @' + name + ' portrait is running ' + animation(picture));
  }
});
