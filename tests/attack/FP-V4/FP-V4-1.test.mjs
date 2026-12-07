import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { profileOf } from '../../../site/data/profiles.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

test('M12: switching to reduced motion during a count displays all final values on the next frame', async t => {
  const env = makeStage({ view: { width: 1440, height: 800 } });
  const { document, stage } = env;
  const now = Date.UTC(2026, 11, 6, 12);
  const profile = mountProfile({
    member: name => members.find(member => member.name === name),
    load: async name => profileOf(name, now),
    now: () => now,
  }, env);
  t.after(() => profile.destroy());
  assert.ok(profile.open({ name: 'ada' }));
  await new Promise(resolve => setImmediate(resolve));
  const dialog = document.body.querySelector('dialog.fp');
  const counters = [...dialog.querySelectorAll('[data-count]')];
  const current = () => counters.map(el => Number(el.textContent.replaceAll(',', '')));
  const final = counters.map(el => Number(el.getAttribute('data-count')));
  stage.advance(160);
  assert.ok(current().some((n, i) => n > 0 && n < final[i]), 'a count has started');
  stage.reduced = true;
  stage.advance(17);
  assert.deepEqual(current(), final, 'the first reduced-motion frame must show the final values');
  assert.equal(stage.frameCount(), 0, 'the count must not request more animation frames');
});
