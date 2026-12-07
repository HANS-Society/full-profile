import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

function controller(env) {
  return mountProfile({
    member: name => members.find(record => record.name === name) ?? null,
    load: () => new Promise(() => {}),
    now: () => 0,
  }, env);
}

function button({ document }) {
  return document.body.appendChild(document.createElement('button'));
}

test('N3 and N9: distinct documents own independent dialogs, focus targets and original overflow values', () => {
  const a = makeStage(), b = makeStage();
  const first = controller(a), second = controller(b);
  const originalA = button(a), originalB = button(b);
  originalA.focus();
  originalB.focus();
  a.document.body.style.setProperty('overflow', 'scroll');
  assert.equal(first.open({ name: 'ada' }), true);
  assert.equal(second.open({ name: 'mira' }), true);
  const inB = b.document.activeElement;
  first.destroy();
  assert.equal(a.document.activeElement, originalA);
  assert.equal(a.document.body.style.getPropertyValue('overflow'), 'scroll');
  assert.equal(b.document.activeElement, inB);
  assert.equal(b.document.body.style.getPropertyValue('overflow'), 'hidden');
  second.destroy();
  assert.equal(b.document.activeElement, originalB);
  assert.equal(b.document.body.style.getPropertyValue('overflow'), '');
});

test('N4 and N9: a second mount can open as focus returns to the first trigger on close', () => {
  const env = makeStage();
  const { document, stage } = env;
  const first = controller(env), second = controller(env);
  const firstButton = button(env), secondButton = button(env);
  document.body.style.setProperty('overflow', 'auto');
  firstButton.focus();
  first.open({ name: 'ada', trigger: firstButton });
  const next = () => { second.open({ name: 'mira', trigger: secondButton }); };
  firstButton.addEventListener('focusin', next);
  first.close();
  stage.advance(1000);
  firstButton.removeEventListener('focusin', next);
  const dialogs = stage.all(document.body, 'dialog.fp');
  assert.equal(dialogs.length, 1);
  assert.equal(dialogs[0].getAttribute('aria-label'), 'Full profile of @mira');
  assert.equal(document.activeElement, dialogs[0].querySelector('.fp-close'));
  first.destroy();
  assert.equal(document.body.style.getPropertyValue('overflow'), 'hidden');
  second.destroy();
  assert.equal(document.activeElement, secondButton);
  assert.equal(document.body.style.getPropertyValue('overflow'), 'auto');
  assert.equal(stage.listenerCount(), 0);
});

test('N3 and N12: a refused mount leaves the active dialog untouched across both directions of handoff', () => {
  const env = makeStage();
  const { document, stage } = env;
  stage.reduced = true;
  const first = controller(env), second = controller(env);
  const page = button(env);
  page.focus();
  for (const [owner, other, name] of [[first, second, 'ada'], [second, first, 'mira']]) {
    assert.equal(owner.open({ name }), true);
    const dialog = document.body.querySelector('dialog.fp');
    const before = [document.activeElement, stage.timerCount(), stage.listenerCount(), stage.writes.length];
    assert.equal(other.open({ name: 'zed' }), false);
    other.close();
    assert.deepEqual([document.activeElement, stage.timerCount(), stage.listenerCount(), stage.writes.length], before);
    owner.close();
    assert.equal(other.open({ name: 'zed' }), false, 'closing still owns the document before the zero-ms timer');
    stage.advance(0);
    assert.equal(dialog.open, false);
    assert.equal(document.activeElement, page);
    assert.equal(document.body.style.getPropertyValue('overflow'), '');
  }
  first.destroy();
  second.destroy();
});
