import assert from 'node:assert/strict';
import test from 'node:test';
import { profile } from './sample-motion.mjs';

test('W12/M7–M9: the same sample markup keeps its live accents only in a modal with motion enabled', () => {
  for (const modal of [false, true]) {
    for (const reduced of [false, true]) {
      const ready = profile('ada', modal, reduced);
      const loading = profile('kenji_m', modal, reduced);
      const failed = profile('zed', modal, reduced);
      const ring = ready.dialog.querySelector('.fp-medal[data-top3="true"]').querySelector('.fp-medal-ring');
      const active = modal && !reduced;
      const accents = [ready.animation(ring, '::before'), ready.animation(ready.dialog.querySelector('.fp-flame')),
        loading.animation(loading.dialog.querySelector('.fp-skel-bar'), '::after')];
      for (const effective of accents) {
        assert.equal(effective !== 'none', active);
      }
      assert.equal(failed.animation(failed.dialog.querySelector('.fp-skel-bar'), '::after'), 'none');
    }
  }
});

test('M1/M3/M10: interrupting an opening stops the Close artwork entrance while the control fades out', () => {
  const { dialog, animation } = profile('ada', true);
  const close = dialog.querySelector('.fp-close');
  const artwork = [[close, '::before'], [close, '::after'],
    [close.querySelector('svg')], [close.querySelector('path')]];
  for (const opening of ['grow', 'rise']) {
    for (const closing of ['shrink', 'fall']) {
      dialog.setAttribute('data-motion', opening);
      const entrance = animation(close);
      assert.notEqual(entrance, 'none');
      const turning = artwork.map(args => animation(...args));
      assert.ok(turning.some(name => name !== 'none' && name !== entrance));
      dialog.setAttribute('data-motion', closing);
      for (const [i, name] of turning.entries()) {
        if (name !== 'none') assert.notEqual(animation(...artwork[i]), name);
      }
      const exit = animation(close);
      assert.notEqual(exit, 'none');
      assert.notEqual(exit, entrance);
    }
  }
});
