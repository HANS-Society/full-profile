import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { profileOf } from '../../../site/data/profiles.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { flip } from '../../../site/profile/flip.js';
import { makeStage } from '../../public/fake-dom.mjs';

// SPEC.md V1 through the stand-in page: the demo's own cases, end to end, with mount.js and the four pieces it uses.
const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const LONG = 'a_very_long_name_020';
const settle = () => new Promise((resolve) => { setImmediate(resolve); });

/** A page with one button per member; each load waits until the test answers it (loads[i].resolve or .reject). */
function page(view) {
  const { document, window, stage } = makeStage(view ? { view } : undefined);
  const rows = {};
  members.forEach((m, i) => {
    const b = document.createElement('button');
    document.body.appendChild(b);
    stage.box(b, { left: 40, top: 300 + 40 * i, width: 120, height: 24 });
    rows[m.name] = b;
  });
  const loads = [];
  const options = {
    member: (name) => members.find((m) => m.name === name) ?? null,
    load: (name) => new Promise((resolve, reject) => { loads.push({ name, resolve, reject }); }),
    now: () => NOW,
  };
  const dialog = () => stage.all(document.body, 'dialog')[0] ?? null;
  return { document, window, stage, rows, loads, options, dialog, q: (s) => dialog()?.querySelector(s) ?? null };
}

test('V1: ghost_7 has no member: nothing opens, nothing is written, nothing loads', () => {
  const p = page();
  const handle = mountProfile(p.options, p);
  p.stage.focus(p.rows.ada);
  assert.equal(handle.open({ name: 'ghost_7', trigger: p.rows.ada }), false);
  assert.deepEqual([p.dialog(), p.loads.length, p.stage.listenerCount(), p.stage.timerCount()], [null, 0, 0, 0]);
  assert.equal(p.document.body.style.getPropertyValue('overflow'), '');
  assert.equal(p.document.activeElement, p.rows.ada);
});

test('V1: the long name closed while it loads, ada opened at once: her profile stays, the late answer is dropped',
  async () => {
    const p = page();
    const handle = mountProfile(p.options, p);
    assert.equal(handle.open({ name: LONG, trigger: p.rows[LONG] }), true);
    handle.close();
    p.stage.advance(300);
    assert.equal(p.dialog(), null);
    assert.equal(handle.open({ name: 'ada', trigger: p.rows.ada }), true);
    p.loads[1].resolve(profileOf('ada', NOW));
    await settle();
    p.loads[0].resolve(profileOf(LONG, NOW));
    await settle();
    assert.equal(p.q('.fp-tile').getAttribute('data-state'), 'ready');
    assert.equal(p.dialog().getAttribute('aria-label'), 'Full profile of @ada');
    assert.equal(p.q('[data-text="agent-0"]').textContent, 'Claude Fable 5.2');
    assert.equal(p.q('.fp-count').textContent, '10 of 12');
  });

test('V1: Try again on zed: failed, then loading, then ready, the numbers counting up once', async () => {
  const p = page();
  const handle = mountProfile(p.options, p);
  handle.open({ name: 'zed', trigger: p.rows.zed });
  p.loads[0].reject(new Error('the stand-in fails zed the first time'));
  await settle();
  assert.equal(p.q('.fp-tile').getAttribute('data-state'), 'failed');
  assert.equal(p.document.activeElement, p.q('.fp-retry'));
  p.stage.click(p.q('.fp-retry'));
  assert.equal(p.q('.fp-tile').getAttribute('data-state'), 'loading');
  p.loads[1].resolve(profileOf('zed', NOW));
  await settle();
  assert.equal(p.q('.fp-tile').getAttribute('data-state'), 'ready');
  const streak = p.q('.fp-stat[data-key="streak"]').querySelector('.fp-num');
  assert.equal(streak.textContent, '0');
  p.stage.advance(1000);
  assert.equal(streak.textContent, '34');
  assert.equal(p.stage.frameCount(), 0, 'the count-up has stopped');
  assert.equal(p.loads.length, 2);
});

test('V1, M10: opened as a sheet, the window widened, then closed: it shrinks onto the trigger from the wide place',
  () => {
    const p = page({ width: 390, height: 844 });
    const handle = mountProfile(p.options, p);
    handle.open({ name: 'mira', trigger: p.rows.mira });
    assert.equal(p.dialog().getAttribute('data-motion'), 'rise');
    p.stage.advance(420);
    p.stage.view.width = 1280;
    p.stage.view.height = 800;
    handle.close();
    assert.equal(p.dialog().getAttribute('data-motion'), 'shrink');
    const move = flip({ left: 40, top: 300 + 40 * 2, width: 120, height: 24 }, p.stage.passportBox);
    const passport = p.q('.fp-passport');
    assert.deepEqual(['--fp-x', '--fp-y', '--fp-s'].map((k) => passport.style.getPropertyValue(k)),
      [`${move.x}px`, `${move.y}px`, String(move.s)]);
  });

test('V1, R5: an agent name and a feed line with markup in them are written as text, never as markup', async () => {
  const p = page();
  const handle = mountProfile(p.options, p);
  handle.open({ name: 'mira', trigger: p.rows.mira });
  const record = profileOf('mira', NOW);
  record.agents.first.name = '<img src=x onerror=alert(1)>';
  record.feed.items[0].line = '<b>bold</b> & "quoted"';
  p.loads[0].resolve(record);
  await settle();
  assert.equal(p.q('[data-text="agent-0"]').textContent, '<img src=x onerror=alert(1)>');
  assert.equal(p.q('[data-text="line-0"]').textContent, '<b>bold</b> & "quoted"');
  assert.equal(p.dialog().querySelector('img[src="x"]'), null);
  assert.equal(p.dialog().querySelector('b'), null);
});
