import test from 'node:test';
import assert from 'node:assert/strict';
import { mountProfile } from '../../site/profile/mount.js';
import { frameMarkup, profileWords, tileMarkup } from '../../site/profile/words.js';
import { wallMarkup } from '../../site/profile/badges.js';
import { passportMarkup } from '../../site/passport/words.js';
import { members } from '../../site/data/members.js';
import { profileOf } from '../../site/data/profiles.js';
import { makeStage } from './fake-dom.mjs';

// SPEC.md section 7, through the stand-in page (tests/public/fake-dom.mjs). The stage's clock starts at 0.
const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const BASE = 'https://app.joinhans.io';
const byName = new Map(members.map((m) => [m.name, m]));
const LONG = 'a_very_long_name_020';
const settle = () => new Promise((resolve) => { setImmediate(resolve); });
const eased = (v, ms) => (ms >= 900 ? v : Math.round(v * (1 - (1 - Math.max(0, ms) / 900) ** 3)));
const comma = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/**
 * A page with one button per member (row i at left 40, top 300 + 40 × i, 120 by 24) and a passport card at 900, 200,
 * 264 by 400. Each load waits until the test answers it: p.loads[i].resolve(record) or .reject(error).
 */
function page({ view, passportBox, reduced = false, ask = true, member } = {}) {
  const { document, window, stage } = makeStage({ view, passportBox });
  stage.reduced = reduced;
  const root = document.createElement('main');
  document.body.appendChild(root);
  const rows = {};
  members.forEach((m, i) => {
    const b = document.createElement('button');
    b.setAttribute('data-passport', m.name);
    root.appendChild(b);
    stage.box(b, { left: 40, top: 300 + 40 * i, width: 120, height: 24 });
    rows[m.name] = b;
  });
  const card = document.createElement('article');
  card.setAttribute('class', 'ppc');
  root.appendChild(card);
  stage.box(card, { left: 900, top: 200, width: 264, height: 400 });
  const loads = [];
  const asked = [];
  const p = {
    document, window, stage, root, rows, card, loads, asked, env: { document, window }, throwNext: false,
    dialog: () => stage.all(document.body, 'dialog')[0] ?? null,
    q: (selector) => p.dialog()?.querySelector(selector) ?? null,
  };
  p.options = {
    member: member ?? ((name) => byName.get(name) ?? null),
    load: (...args) => {
      if (p.throwNext) {
        p.throwNext = false;
        loads.push({ args });
        throw new Error('no answer');
      }
      return new Promise((resolve, reject) => { loads.push({ args, resolve, reject }); });
    },
    ask: (m) => {
      if (!ask) return null;
      const button = document.createElement('button');
      button.setAttribute('class', 'demo-ask');
      asked.push({ name: m.name, button });
      return button;
    },
    now: () => NOW,
    base: BASE,
  };
  return p;
}

/** Opens ada from the card (or as `request` says) and answers her load with `record` (default: her profile). */
async function ready(p, record = profileOf('ada', NOW), request = { name: 'ada', card: p.card, trigger: p.rows.ada }) {
  const handle = mountProfile(p.options, p.env);
  assert.equal(handle.open(request), true);
  p.loads.at(-1).resolve(record);
  await settle();
  return handle;
}
const fp = (el) => ['--fp-x', '--fp-y', '--fp-s'].map((k) => el.style.getPropertyValue(k));
const lean = (p) => {
  const card = p.q('.fp-passport').querySelector('.ppc');
  return [card.style.getPropertyValue('--ppc-tx'), card.style.getPropertyValue('--ppc-ty')];
};

test('N1: the options are checked first, types before values; nothing happens before open', () => {
  const p = page();
  const o = p.options;
  for (const bad of [null, [], { ...o, member: null }, { ...o, load: 5 }, { ...o, now: undefined }, { ...o, ask: 'x' },
    { ...o, base: 5 }, { ...o, base: 'https://example.com', load: null }]) {
    assert.throws(() => mountProfile(bad, p.env), TypeError);
  }
  assert.throws(() => mountProfile({ ...o, base: 'https://joinhans.io' }, p.env), RangeError);
  assert.throws(() => mountProfile({ ...o, base: `${BASE}/` }, p.env), RangeError);
  const { base, ...noBase } = o;
  const handle = mountProfile({ ...noBase, ask: null }, p.env);
  assert.deepEqual(['open', 'close', 'destroy'].map((k) => typeof handle[k]), ['function', 'function', 'function']);
  assert.deepEqual([p.stage.writes.length, p.stage.listenerCount(), p.stage.timerCount(), p.dialog()], [0, 0, 0, null]);
  assert.equal(base, BASE);
});

test('N3 to N5: open from the card: the dialog, the page\'s button, the grow, the focus, one load', () => {
  const p = page();
  const handle = mountProfile(p.options, p.env);
  assert.equal(handle.open({ name: 'ada', card: p.card, trigger: p.rows.ada }), true);
  const d = p.dialog();
  assert.equal(d.parentElement, p.document.body);
  assert.equal(d.tagName, 'DIALOG');
  assert.deepEqual([d.getAttribute('class'), d.getAttribute('aria-label'), d.open],
    ['fp', 'Full profile of @ada', true]);
  assert.deepEqual(p.stage.writes, [frameMarkup(byName.get('ada'), { base: BASE, ask: true })]);
  assert.deepEqual(p.asked.map((a) => a.name), ['ada']);
  assert.equal(p.asked[0].button.parentElement, p.q('[data-slot="ask"]'));
  assert.equal(p.document.body.style.getPropertyValue('overflow'), 'hidden');
  assert.deepEqual(fp(p.q('.fp-passport')), ['755px', '56px', '0.7273']);
  assert.equal(d.getAttribute('data-motion'), 'grow');
  assert.equal(p.document.activeElement, p.q('.fp-close'));
  assert.equal(p.stage.inert(p.rows.ada), true, 'the page behind is inert');
  assert.deepEqual(p.loads.map((l) => l.args), [['ada']]);
  assert.equal(p.q('.fp-tile').getAttribute('data-state'), 'loading');
  assert.equal(p.stage.timerCount(), 1);
});

test('N4: no page button when ask gives none', () => {
  const p = page({ ask: false });
  mountProfile(p.options, p.env).open({ name: 'mira' });
  assert.deepEqual(p.stage.writes, [frameMarkup(byName.get('mira'), { base: BASE, ask: false })]);
});

test('N5: the box it grows from, and when it rises instead', () => {
  const cases = [
    ['the card has no size: the trigger', {}, (p) => { p.stage.box(p.card, { left: 0, top: 0, width: 0, height: 9 }); },
      true, 'grow', ['-177px', '-32px', '0.3306']],
    ['nothing to grow from', {}, () => {}, false, 'rise', ['', '', '']],
    ['a phone', { view: { width: 390, height: 800 } }, () => {}, true, 'rise', ['', '', '']],
    ['no passport size', { passportBox: { left: 0, top: 0, width: 0, height: 0 } }, () => {}, true, 'rise',
      ['', '', '']],
    ['reduced motion', { reduced: true }, () => {}, true, null, ['', '', '']],
  ];
  for (const [what, setup, before, given, motion, move] of cases) {
    const p = page(setup);
    before(p);
    const handle = mountProfile(p.options, p.env);
    assert.equal(handle.open(given ? { name: 'ada', card: p.card, trigger: p.rows.ada } : { name: 'ada' }), true, what);
    assert.equal(p.dialog().getAttribute('data-motion'), motion, what);
    assert.deepEqual(fp(p.q('.fp-passport')), move, what);
    assert.equal(p.document.activeElement, p.q('.fp-close'), what);
  }
});

test('N3: open refuses, doing nothing; wrong types throw', () => {
  const p = page({ member: (name) => {
    if (name === 'boom_1') throw new Error('no');
    if (name === 'other_1') return byName.get('ada');
    if (name === 'bad_one') return { ...byName.get('ada'), name: 'bad_one', level: 9 };
    return byName.get(name) ?? null;
  } });
  const handle = mountProfile(p.options, p.env);
  for (const name of ['Ada', 'ad', 'ghost_7', 'boom_1', 'other_1', 'bad_one']) {
    assert.equal(handle.open({ name }), false, name);
  }
  assert.deepEqual([p.stage.writes.length, p.stage.listenerCount(), p.loads.length, p.dialog()], [0, 0, 0, null]);
  for (const bad of [null, 'ada', {}, { name: 5 }, { name: 'ada', card: 'x' }, { name: 'ada', trigger: 5 }]) {
    assert.throws(() => handle.open(bad), TypeError);
  }
  assert.equal(handle.open({ name: 'ada', card: null, trigger: null }), true);
  assert.equal(handle.open({ name: 'mira' }), false, 'one at a time');
  p.stage.escape();
  assert.equal(handle.open({ name: 'mira' }), false, 'not while it closes');
  assert.deepEqual([p.stage.all(p.document.body, 'dialog').length, p.loads.length], [1, 1]);
});

test('N6, N7: the answer paints the tile, the wall and the texts, and the numbers count up', async () => {
  const p = page();
  const base = profileOf('ada', NOW);
  const record = { ...base, facts: { ...base.facts, tasks: 24892 } };
  await ready(p, record);
  const tile = p.q('.fp-tile');
  assert.equal(tile.getAttribute('data-state'), 'ready');
  assert.equal(tile.hasAttribute('aria-busy'), false);
  assert.deepEqual(p.stage.writes.slice(1), [tileMarkup(record, { now: NOW }), wallMarkup(record)]);
  const words = profileWords(record, { now: NOW });
  words.agents.forEach((a, i) => assert.equal(p.q(`[data-text="agent-${i}"]`).textContent, a.name));
  words.feed.forEach((e, i) => assert.equal(p.q(`[data-text="line-${i}"]`).textContent, e.line));
  const numbers = p.stage.all(tile, '[data-count]');
  const values = numbers.map((n) => Number(n.getAttribute('data-count')));
  assert.deepEqual(values, [24892, 7, 0, 12, 100]);
  assert.deepEqual(numbers.map((n) => n.textContent), ['0', '0', '0', '0', '0'], 'at once');
  assert.equal(p.stage.frameCount(), 1);
  p.stage.advance(450);
  assert.deepEqual(numbers.map((n) => n.textContent), values.map((v) => comma(eased(v, 432))), 'frames from 16 ms');
  assert.equal(p.stage.frameCount(), 1, 'one frame request at a time');
  p.stage.advance(465);
  assert.equal(p.stage.frameCount(), 1, 'still counting at 915 ms (frame 912 is 896 ms in)');
  p.stage.advance(13);
  assert.deepEqual(numbers.map((n) => n.textContent), ['24,892', '7', '0', '12', '100']);
  assert.equal(p.stage.frameCount(), 0);
  const allowed = new Set([...words.agents.map((a) => a.name), ...words.feed.map((e) => e.line)]);
  const counted = (t) => values.some((v) => Array.from({ length: 58 }, (_, k) => comma(eased(v, k * 16))).includes(t));
  for (const t of p.stage.texts) assert.ok(allowed.has(t) || t === '0' || counted(t), `text ${JSON.stringify(t)}`);
});

test('N7: a newer record redraws the passport; reduced motion keeps the numbers as written', async () => {
  const p = page();
  const record = { ...profileOf('mira', NOW), level: 2 };
  await ready(p, record, { name: 'mira' });
  assert.equal(p.stage.writes.at(-1), passportMarkup(record, { base: BASE, ask: false }));
  assert.equal(p.q('.fp-passport').querySelector('.ppc').getAttribute('data-level'), '2');
  const q = page({ reduced: true });
  await ready(q);
  assert.equal(q.stage.frameCount(), 0);
  assert.deepEqual(q.stage.all(q.q('.fp-tile'), '[data-count]').map((n) => n.textContent),
    ['64', '7', '0', '12', '100']);
  assert.equal(q.stage.texts.includes('0'), false);
});

test('N6, N8: failed loads, Try again, and what counts as an answer', async () => {
  const p = page();
  mountProfile(p.options, p.env).open({ name: 'ada', trigger: p.rows.ada });
  const tile = () => p.q('.fp-tile');
  const retry = () => {
    p.stage.click(p.q('.fp-retry'));
    assert.equal(tile().getAttribute('data-state'), 'loading');
    assert.equal(tile().getAttribute('aria-busy'), 'true');
    assert.equal(p.document.activeElement, p.q('.fp-close'));
  };
  const failed = async (what) => {
    await settle();
    assert.equal(tile().getAttribute('data-state'), 'failed', what);
    assert.equal(tile().hasAttribute('aria-busy'), false, what);
  };
  p.loads[0].reject(new Error('down'));
  await failed('a rejected promise');
  assert.equal(p.document.activeElement, p.q('.fp-retry'), 'the focus moves from the X to Try again');
  retry();
  p.loads[1].resolve(profileOf('mira', NOW));
  await failed('another member\'s record');
  retry();
  p.loads[2].resolve({ ...profileOf('ada', NOW), streak: null });
  await failed('a record that breaks section 2');
  p.throwNext = true;
  retry();
  await failed('a load that throws');
  p.stage.click(p.q('.fp-retry'));
  p.stage.click(p.q('.fp-retry'));
  assert.equal(p.loads.length, 5, 'Try again while it loads does nothing');
  p.loads[4].resolve(profileOf('ada', NOW));
  await settle();
  assert.equal(tile().getAttribute('data-state'), 'ready');
  assert.deepEqual(p.loads.map((l) => l.args), Array(5).fill(['ada']));
});

test('N6, S5: closed while it loads, ada opened at once, and the late answer is dropped', async () => {
  const p = page();
  const handle = mountProfile(p.options, p.env);
  handle.open({ name: LONG, trigger: p.rows[LONG] });
  p.stage.escape();
  p.stage.advance(299);
  assert.equal(handle.open({ name: 'ada' }), false);
  p.stage.advance(1);
  assert.equal(p.dialog(), null);
  assert.equal(handle.open({ name: 'ada', trigger: p.rows.ada }), true);
  p.loads[0].resolve(profileOf(LONG, NOW));
  await settle();
  assert.equal(p.q('.fp-tile').getAttribute('data-state'), 'loading');
  assert.equal(p.stage.writes.includes(tileMarkup(profileOf(LONG, NOW), { now: NOW })), false);
  p.loads[1].resolve(profileOf('ada', NOW));
  await settle();
  assert.equal(p.stage.writes.at(-2), tileMarkup(profileOf('ada', NOW), { now: NOW }));
});

test('N9: the X shrinks the passport back to the trigger; shut puts everything back', async () => {
  const p = page();
  p.document.body.style.setProperty('overflow', 'clip');
  await ready(p);
  const d = p.dialog();
  p.stage.pointTo(p.q('.fp-passport').querySelector('.ppc'));
  p.stage.moveTo(368.25, 64);
  const writes = p.stage.writes.length;
  p.stage.click(p.q('.fp-close').children[0]);
  assert.equal(d.getAttribute('data-motion'), 'shrink');
  assert.deepEqual(fp(p.q('.fp-passport')), ['-177px', '-32px', '0.3306']);
  assert.deepEqual(lean(p), ['0', '0']);
  p.stage.advance(299);
  assert.equal(d.open, true);
  p.stage.advance(1);
  assert.deepEqual([d.open, d.parentElement, p.dialog()], [false, null, null]);
  assert.equal(p.document.body.style.getPropertyValue('overflow'), 'clip');
  assert.equal(p.document.activeElement, p.rows.ada);
  assert.deepEqual([p.stage.listenerCount(), p.stage.timerCount(), p.stage.frameCount()], [0, 0, 0]);
  assert.equal(p.stage.writes.length, writes, 'closing writes no markup');
});

test('N9: a close while the passport still grows shrinks it from its box at rest', () => {
  const p = page();
  p.stage.passportMoving = { left: 500, top: 150, width: 300, height: 460 };
  const handle = mountProfile(p.options, p.env);
  handle.open({ name: 'ada', card: p.card, trigger: p.rows.ada });
  assert.deepEqual(fp(p.q('.fp-passport')), ['755px', '56px', '0.7273'], 'the grow, from the box at rest');
  p.stage.advance(100);
  assert.equal(p.stage.escape().defaultPrevented, true);
  assert.equal(p.dialog().getAttribute('data-motion'), 'shrink');
  assert.deepEqual(fp(p.q('.fp-passport')), ['-177px', '-32px', '0.3306'], 'flip(the trigger, the passport at rest)');
});

test('N9: Esc, the cancel event, the backdrop and close(); fall when the trigger is gone', () => {
  const ways = {
    escape: (p) => assert.equal(p.stage.escape().defaultPrevented, true),
    cancel: (p) => assert.equal(p.stage.cancel().defaultPrevented, true),
    backdrop: (p) => p.stage.click(p.q('.fp-backdrop')),
    close: (p, handle) => handle.close(),
  };
  for (const [what, act] of Object.entries(ways)) {
    const p = page();
    const handle = mountProfile(p.options, p.env);
    handle.open({ name: 'ada', card: p.card, trigger: p.rows.ada });
    p.rows.ada.remove();
    act(p, handle);
    const d = p.dialog();
    assert.deepEqual([d.open, d.getAttribute('data-motion')], [true, 'fall'], what);
    p.stage.advance(300);
    assert.equal(p.dialog(), null, what);
    assert.equal(p.document.body.style.getPropertyValue('overflow'), '', what);
    assert.equal(p.document.activeElement, p.document.body, `${what}: the trigger is gone`);
  }
  const p = page({ reduced: true });
  const handle = mountProfile(p.options, p.env);
  handle.open({ name: 'ada', card: p.card, trigger: p.rows.ada });
  handle.close();
  assert.equal(p.dialog().hasAttribute('data-motion'), false);
  p.stage.advance(0);
  assert.equal(p.dialog(), null, 'with reduced motion it goes at once');
});

test('N9: with no trigger, the focus goes back to what had it, when it is still on the page', () => {
  for (const gone of [false, true]) {
    const p = page();
    const handle = mountProfile(p.options, p.env);
    p.stage.focus(p.rows.kenji_m);
    handle.open({ name: 'ada' });
    if (gone) p.rows.kenji_m.remove();
    handle.close();
    p.stage.advance(300);
    assert.equal(p.document.activeElement, gone ? p.document.body : p.rows.kenji_m);
  }
});

test('N10: the big passport leans towards the pointer', async () => {
  const p = page();
  await ready(p);
  p.stage.pointTo(p.q('.fp-passport').querySelector('.ppc'));
  p.stage.moveTo(368.25, 64);
  assert.deepEqual(lean(p), ['0.5', '-1']);
  p.stage.moveTo(204.9, 374.8);
  assert.deepEqual(lean(p), ['-0.4', '0.11']);
  p.stage.moveTo(2000, -50);
  assert.deepEqual(lean(p), ['1', '-1']);
  p.stage.pointTo(p.q('.fp-tile'));
  assert.deepEqual(lean(p), ['0', '0']);
  p.stage.pointTo(p.q('.fp-passport'), { pointerType: 'touch' });
  p.stage.moveTo(368.25, 64);
  assert.deepEqual(lean(p), ['0', '0'], 'not for touch');
  p.stage.pointTo(p.q('.fp-passport'));
  p.stage.reduced = true;
  p.stage.moveTo(368.25, 64);
  assert.deepEqual(lean(p), ['0', '0'], 'not with reduced motion');
  p.stage.reduced = false;
  p.stage.moveTo(368.25, 64);
  assert.deepEqual(lean(p), ['0.5', '-1']);
  p.stage.pointTo(null);
  assert.deepEqual(lean(p), ['0', '0'], 'a pointerout to nothing: the pointer left the window');
});

test('N11: it listens on its dialog only, with one timer at most', () => {
  const p = page();
  const handle = mountProfile(p.options, p.env);
  handle.open({ name: 'ada', card: p.card, trigger: p.rows.ada });
  p.stage.key(p.root, 'Escape');
  p.stage.click(p.root);
  p.stage.scroll();
  assert.equal(p.dialog().getAttribute('data-motion'), 'grow', 'the page\'s own events are not the profile\'s');
  assert.equal(p.stage.timerCount(), 1);
  p.stage.advance(100);
  handle.close();
  assert.equal(p.stage.timerCount(), 1, 'the close replaces the grow timer');
  p.stage.advance(300);
  assert.deepEqual([p.stage.listenerCount(), p.stage.timerCount()], [0, 0]);
});

test('N12: destroy takes everything away at once, and only once', async () => {
  const p = page();
  const handle = await ready(p);
  p.stage.advance(100);
  handle.destroy();
  assert.equal(p.dialog(), null);
  assert.deepEqual([p.stage.listenerCount(), p.stage.timerCount(), p.stage.frameCount()], [0, 0, 0]);
  assert.equal(p.document.body.style.getPropertyValue('overflow'), '');
  assert.equal(p.document.activeElement, p.rows.ada);
  assert.equal(handle.open({ name: 'mira' }), false);
  handle.close();
  handle.destroy();
  assert.equal(p.dialog(), null);
  const q = page();
  const late = mountProfile(q.options, q.env);
  late.open({ name: 'ada' });
  late.destroy();
  q.loads[0].resolve(profileOf('ada', NOW));
  await settle();
  assert.equal(q.stage.writes.length, 1, 'an answer after destroy is dropped');
});

test('B8i: no console, no network', async () => {
  const kept = { ...console, fetch: globalThis.fetch };
  const said = [];
  for (const k of ['log', 'info', 'warn', 'error', 'debug', 'trace']) console[k] = (...a) => said.push([k, ...a]);
  globalThis.fetch = (...a) => { said.push(['fetch', ...a]); return Promise.reject(new Error('no')); };
  try {
    const p = page();
    const handle = mountProfile(p.options, p.env);
    handle.open({ name: 'zed', trigger: p.rows.zed });
    p.loads[0].reject(new Error('down'));
    await settle();
    p.stage.click(p.q('.fp-retry'));
    p.loads[1].resolve(profileOf('zed', NOW));
    await settle();
    p.stage.advance(1000);
    p.stage.escape();
    p.stage.advance(300);
    handle.destroy();
  } finally {
    for (const k of ['log', 'info', 'warn', 'error', 'debug', 'trace']) console[k] = kept[k];
    globalThis.fetch = kept.fetch;
  }
  assert.deepEqual(said, []);
});
