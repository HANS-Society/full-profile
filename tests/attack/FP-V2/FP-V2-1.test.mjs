import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

test('N3 and N9: opening from a page hook never gives two mounts the same document scroll lock', () => {
  const env = makeStage();
  const { document, stage } = env;
  const body = document.body;
  body.style.setProperty('overflow', 'auto');
  const options = {
    member: name => members.find(record => record.name === name) ?? null,
    load: () => new Promise(() => {}),
    now: () => 0,
  };
  const second = mountProfile(options, env);
  const first = mountProfile({
    ...options,
    ask: () => { second.open({ name: 'mira' }); return null; },
  }, env);
  first.open({ name: 'ada' });
  const count = () => stage.all(body, 'dialog.fp').filter(dialog => dialog.open).length;
  const peak = count();
  // Mira opens before Ada paints. Tear down in modal insertion order.
  second.destroy();
  const midway = body.style.getPropertyValue('overflow');
  const remaining = count();
  first.destroy();
  assert.deepEqual([peak, midway, body.style.getPropertyValue('overflow')], [1, remaining ? 'hidden' : 'auto', 'auto']);
});
