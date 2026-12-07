import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

function page() {
  const env = makeStage();
  const { document, stage } = env;
  const body = document.body;
  body.style.setProperty('overflow', 'auto');
  const button = () => body.appendChild(document.createElement('button'));
  const loads = [];
  const options = {
    member: name => members.find(member => member.name === name),
    load: name => { loads.push(name); return new Promise(() => {}); },
    now: () => 0,
  };
  return { env, stage, body, button, loads, options };
}

test('destroying a canceled setup frees the page without leaving a shut timer on its replacement', t => {
  const { env, stage, body, loads, options } = page();
  const next = mountProfile(options, env);
  const first = mountProfile({ ...options, ask() { first.close(); return null; } }, env);
  t.after(() => { first.destroy(); next.destroy(); });
  assert.equal(first.open({ name: 'ada' }), false);
  stage.advance(150);
  assert.equal(next.open({ name: 'mira' }), false);
  first.destroy();
  assert.equal(next.open({ name: 'mira' }), true);
  stage.advance(300);
  assert.equal(body.querySelector('dialog.fp').getAttribute('aria-label'), 'Full profile of @mira');
  assert.equal(body.style.getPropertyValue('overflow'), 'hidden');
  assert.deepEqual(loads, ['mira']);
  next.destroy();
  assert.equal(body.style.getPropertyValue('overflow'), 'auto');
  assert.equal(stage.timerCount() + stage.listenerCount(), 0);
});

test('the same controller opens on the next turn after its first Ask callback cancels a reduced-motion setup', t => {
  const { env, stage, body, loads, options } = page();
  stage.reduced = true;
  let cancel = true;
  const profile = mountProfile({ ...options, ask() {
    if (cancel) { cancel = false; profile.close(); }
    return null;
  } }, env);
  t.after(() => profile.destroy());
  assert.equal(profile.open({ name: 'ada' }), false);
  assert.equal(profile.open({ name: 'mira' }), false);
  stage.advance(0);
  assert.equal(profile.open({ name: 'mira' }), true);
  assert.equal(body.querySelector('dialog.fp').hasAttribute('data-motion'), false);
  assert.deepEqual(loads, ['mira']);
  profile.close();
  stage.advance(0);
  assert.equal(body.querySelector('dialog.fp'), null);
});

test('a new open from restored focus gets its own opener and keeps the page locked until it closes', t => {
  const { env, stage, body, button, loads, options } = page();
  const opener = button(), other = button();
  let reopen = false, accepted = false;
  const first = mountProfile({ ...options, member(name) {
    other.focus();
    return options.member(name);
  } }, env);
  const second = mountProfile(options, env);
  opener.addEventListener('focus', () => {
    if (reopen) { reopen = false; accepted = second.open({ name: 'mira', trigger: other }); }
  });
  t.after(() => { first.destroy(); second.destroy(); });
  opener.focus();
  assert.ok(first.open({ name: 'ada' }));
  reopen = true;
  first.close();
  stage.advance(300);
  assert.equal(accepted, true);
  assert.deepEqual(loads, ['ada', 'mira']);
  assert.equal(body.querySelector('dialog.fp').getAttribute('aria-label'), 'Full profile of @mira');
  assert.equal(body.style.getPropertyValue('overflow'), 'hidden');
  second.close();
  stage.advance(300);
  assert.equal(env.document.activeElement, other);
  assert.equal(body.style.getPropertyValue('overflow'), 'auto');
});
