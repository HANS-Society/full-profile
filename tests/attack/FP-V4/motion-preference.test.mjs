import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { profileOf } from '../../../site/data/profiles.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

test('M12: enabling reduced motion before the answer skips the count without replaying it', async t => {
  const env = makeStage();
  const now = Date.UTC(2026, 11, 6, 12);
  let answer;
  const profile = mountProfile({
    member: name => members.find(member => member.name === name),
    load: () => new Promise(resolve => { answer = resolve; }),
    now: () => now,
  }, env);
  t.after(() => profile.destroy());
  assert.ok(profile.open({ name: 'ada' }));
  env.stage.reduced = true;
  answer(profileOf('ada', now));
  await new Promise(resolve => setImmediate(resolve));
  const dialog = env.document.body.querySelector('dialog.fp');
  const counters = [...dialog.querySelectorAll('[data-count]')];
  assert.ok(counters.length > 0);
  const checkCounters = () => {
    for (const el of counters) assert.equal(el.textContent.replaceAll(',', ''), el.getAttribute('data-count'));
    assert.equal(env.stage.frameCount(), 0);
  };
  checkCounters();
  env.stage.reduced = false;
  env.stage.advance(1000);
  checkCounters();
});
