import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

const member = name => members.find(record => record.name === name) ?? null;
const pending = () => new Promise(() => {});
const options = { member, load: pending, now: () => 0 };
const dialog = env => env.document.body.querySelector('dialog.fp');
const flush = () => new Promise(resolve => setImmediate(resolve));

test('N3: destroying an idle controller inside lookup preserves the other mount’s pending open', () => {
  const env = makeStage();
  const idle = mountProfile(options, env);
  const next = mountProfile(options, env);
  const nested = [];
  const owner = mountProfile({ ...options, member(name) {
    idle.destroy();
    nested.push(next.open({ name: 'mira' }));
    return member(name);
  } }, env);
  assert.equal(owner.open({ name: 'ada' }), true);
  assert.deepEqual(nested, [false]);
  assert.equal(env.stage.writes.length, 1);
  assert.equal(dialog(env).getAttribute('aria-label'), 'Full profile of @ada');
  owner.destroy();
  assert.equal(next.open({ name: 'mira' }), true);
  next.destroy();
  assert.equal(env.stage.timerCount(), 0);
});

test('N3 and N12: destruction inside ask releases the document before a replacement opens from that hook', () => {
  const env = makeStage();
  const body = env.document.body;
  body.style.setProperty('overflow', 'scroll');
  const button = body.appendChild(env.document.createElement('button'));
  button.focus();
  const loads = [];
  const load = name => { loads.push(name); return pending(); };
  const replacement = mountProfile({ ...options, load }, env);
  const successorOpened = [];
  const first = mountProfile({ ...options, load, ask() {
    first.destroy();
    successorOpened.push(replacement.open({ name: 'mira', trigger: button }));
    return env.document.createElement('button');
  } }, env);
  assert.equal(first.open({ name: 'ada' }), false);
  assert.deepEqual(successorOpened, [true]);
  assert.deepEqual(loads, ['mira']);
  assert.equal(env.stage.writes.length, 1);
  assert.equal(dialog(env).getAttribute('aria-label'), 'Full profile of @mira');
  first.destroy();
  assert.equal(body.style.getPropertyValue('overflow'), 'hidden');
  replacement.destroy();
  assert.equal(body.style.getPropertyValue('overflow'), 'scroll');
  assert.equal(env.document.activeElement, button);
  assert.equal(env.stage.listenerCount(), 0);
});

test('N6 and N9: a stale rejection after transfer cannot move focus or paint the next mount’s tile', async () => {
  const env = makeStage();
  env.stage.reduced = true;
  let reject;
  const first = mountProfile({ ...options, load: () => new Promise((_, fail) => { reject = fail; }) }, env);
  const second = mountProfile(options, env);
  assert.equal(first.open({ name: 'ada' }), true);
  first.close();
  assert.equal(second.open({ name: 'mira' }), false);
  env.stage.advance(0);
  assert.equal(second.open({ name: 'mira' }), true);
  const current = dialog(env);
  const writes = env.stage.writes.slice();
  reject(new Error('old load failed'));
  await flush();
  assert.deepEqual(env.stage.writes, writes);
  assert.equal(current.querySelector('.fp-tile').getAttribute('data-state'), 'loading');
  assert.equal(env.document.activeElement, current.querySelector('.fp-close'));
  first.destroy();
  second.destroy();
  assert.equal(env.stage.timerCount(), 0);
  assert.equal(env.stage.frameCount(), 0);
});
