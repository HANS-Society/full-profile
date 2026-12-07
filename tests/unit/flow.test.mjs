import test from 'node:test';
import assert from 'node:assert/strict';
import { nextFlow, startFlow } from '../../site/profile/flow.js';
import { CLOSE_MS, GROW_MS } from '../../site/profile/flip.js';

// FP-4's own tests of SPEC.md S1 to S7: every cell of S5's table, and the order of the checks.
const state = (phase, data, seq = 3, name = 'ada') => ({ phase, name, data, seq });
const CLOSED = { phase: 'closed', name: null, data: 'none', seq: 3 };
const EVENTS = {
  open: { type: 'open', name: 'mira', motion: true },
  grown: { type: 'grown' },
  answer: { type: 'answer', seq: 3, ok: true },
  retry: { type: 'retry' },
  close: { type: 'close', motion: true },
  shut: { type: 'shut' },
};
const same = (s) => ({ state: { ...s }, load: null, paint: null, after: null });
/** Every state a well-formed flow can be in, with seq 3. */
const STATES = [CLOSED, ...['opening', 'open', 'closing'].flatMap((phase) =>
  ['loading', 'ready', 'failed'].map((data) => state(phase, data)))];

test('S5: open starts a profile only from closed', () => {
  for (const motion of [true, false]) {
    assert.deepEqual(nextFlow(CLOSED, { type: 'open', name: 'mira', motion }), {
      state: { phase: 'opening', name: 'mira', data: 'loading', seq: 4 },
      load: { name: 'mira', seq: 4 },
      paint: 'open',
      after: { type: 'grown', ms: motion ? GROW_MS : 0 },
    });
  }
  for (const s of STATES.slice(1)) assert.deepEqual(nextFlow(s, EVENTS.open), same(s), JSON.stringify(s));
});

test('S5: grown moves opening to open and nothing else', () => {
  for (const s of STATES) {
    const want = s.phase === 'opening' ? { state: { ...s, phase: 'open' }, load: null, paint: null, after: null }
      : same(s);
    assert.deepEqual(nextFlow(s, EVENTS.grown), want, JSON.stringify(s));
  }
});

test('S5: an answer counts only while opening or open, loading, and for the newest load', () => {
  for (const s of STATES) {
    for (const ok of [true, false]) {
      for (const seq of [2, 3, 4]) {
        const counts = (s.phase === 'opening' || s.phase === 'open') && s.data === 'loading' && seq === 3;
        const word = ok ? 'ready' : 'failed';
        const want = counts ? { state: { ...s, data: word }, load: null, paint: word, after: null } : same(s);
        assert.deepEqual(nextFlow(s, { type: 'answer', seq, ok }), want, `${JSON.stringify(s)} ${seq} ${ok}`);
      }
    }
  }
});

test('S5: Try again loads again only after a failure, while opening or open', () => {
  for (const s of STATES) {
    const counts = (s.phase === 'opening' || s.phase === 'open') && s.data === 'failed';
    const want = counts
      ? { state: { ...s, data: 'loading', seq: 4 }, load: { name: 'ada', seq: 4 }, paint: 'loading', after: null }
      : same(s);
    assert.deepEqual(nextFlow(s, EVENTS.retry), want, JSON.stringify(s));
  }
});

test('S5: close runs back from opening or open, with or without motion', () => {
  for (const s of STATES) {
    for (const motion of [true, false]) {
      const counts = s.phase === 'opening' || s.phase === 'open';
      const want = counts ? { state: { ...s, phase: 'closing' }, load: null, paint: 'close',
        after: { type: 'shut', ms: motion ? CLOSE_MS : 0 } } : same(s);
      assert.deepEqual(nextFlow(s, { type: 'close', motion }), want, JSON.stringify(s));
    }
  }
});

test('S5: shut ends only a closing, and keeps the seq', () => {
  for (const s of STATES) {
    const want = s.phase === 'closing'
      ? { state: { phase: 'closed', name: null, data: 'none', seq: 3 }, load: null, paint: 'shut', after: null }
      : same(s);
    assert.deepEqual(nextFlow(s, EVENTS.shut), want, JSON.stringify(s));
  }
});

test('S1, S5: the seq only grows, one per load, and an old answer never paints', () => {
  let step = nextFlow(startFlow(), { type: 'open', name: 'ada', motion: false });
  step = nextFlow(step.state, { type: 'answer', seq: 1, ok: false });
  step = nextFlow(step.state, EVENTS.retry);
  assert.equal(step.state.seq, 2);
  assert.equal(nextFlow(step.state, { type: 'answer', seq: 1, ok: true }).paint, null);
  step = nextFlow(step.state, { type: 'close', motion: false });
  step = nextFlow(step.state, EVENTS.shut);
  assert.equal(step.state.seq, 2);
  step = nextFlow(step.state, { type: 'open', name: 'zed', motion: true });
  assert.deepEqual(step.load, { name: 'zed', seq: 3 });
  assert.equal(nextFlow(step.state, { type: 'answer', seq: 2, ok: true }).paint, null);
  assert.equal(nextFlow(step.state, { type: 'answer', seq: 3, ok: true }).paint, 'ready');
});

test('S3: the state\'s types, then its values', () => {
  for (const s of [null, undefined, [], 'closed', 0]) assert.throws(() => nextFlow(s, EVENTS.grown), TypeError);
  const types = [{ phase: 1 }, { phase: null }, { name: 5 }, { name: undefined }, { data: null }, { seq: '3' },
    { seq: Number.NaN }, { seq: Number.POSITIVE_INFINITY }];
  for (const edit of types) {
    assert.throws(() => nextFlow({ ...state('open', 'ready'), ...edit }, EVENTS.grown), TypeError,
      JSON.stringify(edit));
  }
  const missing = state('open', 'ready');
  delete missing.seq;
  assert.throws(() => nextFlow(missing, EVENTS.grown), TypeError);
  const values = [{ phase: 'shut' }, { phase: 'Open' }, { data: 'done' }, { name: 'Ada' }, { name: 'ab' },
    { name: 'a'.repeat(21) }, { name: 'a-b' }, { data: 'none' }, { seq: -1 }, { seq: 1.5 }, { seq: 2 ** 53 }];
  for (const edit of values) {
    assert.throws(() => nextFlow({ ...state('open', 'ready'), ...edit }, EVENTS.grown), RangeError,
      JSON.stringify(edit));
  }
  assert.throws(() => nextFlow({ ...CLOSED, name: 'ada' }, EVENTS.grown), RangeError, 'closed holds no name');
  assert.throws(() => nextFlow({ ...CLOSED, data: 'ready' }, EVENTS.grown), RangeError, 'closed holds no data');
  assert.throws(() => nextFlow({ ...state('open', 'ready'), phase: 'shut', seq: '1' }, EVENTS.grown), TypeError,
    'every type before any value');
  assert.doesNotThrow(() => nextFlow(state('open', 'ready', 0, 'a_very_long_name_020'), EVENTS.grown));
});

test('S3, S4: the state before the event', () => {
  assert.throws(() => nextFlow({ ...CLOSED, seq: -1 }, null), RangeError);
  assert.throws(() => nextFlow({ ...CLOSED, seq: -1 }, { type: 'nope' }), RangeError);
  assert.throws(() => nextFlow(null, { type: 'nope' }), TypeError);
});

test('S4: the event: its record and type, then the keys its type reads', () => {
  for (const e of [null, undefined, [], 'open', { type: 1 }, {}]) {
    assert.throws(() => nextFlow(CLOSED, e), TypeError, JSON.stringify(e));
  }
  for (const type of ['Open', 'load', '', 'painted']) assert.throws(() => nextFlow(CLOSED, { type }), RangeError, type);
  const typeErrors = [{ type: 'open', motion: true }, { type: 'open', name: 'ada' }, { type: 'open', name: 7,
    motion: true },
    { type: 'open', name: 'ada', motion: 'yes' }, { type: 'answer', ok: true }, { type: 'answer', seq: '1', ok: true },
    { type: 'answer', seq: Number.NaN, ok: true }, { type: 'answer', seq: 1 }, { type: 'answer', seq: 1, ok: 1 },
    { type: 'close' }, { type: 'close', motion: null }, { type: 'open', name: 'Ada', motion: 1 },
    { type: 'answer', seq: -1, ok: 'no' }];
  for (const e of typeErrors) assert.throws(() => nextFlow(CLOSED, e), TypeError, JSON.stringify(e));
  const rangeErrors = [{ type: 'open', name: 'Ada', motion: true }, { type: 'open', name: 'ad', motion: false },
    { type: 'answer', seq: -1, ok: true }, { type: 'answer', seq: 0.5, ok: false }, { type: 'answer',
      seq: 2 ** 53, ok: true }];
  for (const e of rangeErrors) assert.throws(() => nextFlow(CLOSED, e), RangeError, JSON.stringify(e));
});

test('S4: other keys, and the keys of other types, are not read', () => {
  const odd = { name: 5, motion: 'x', seq: 'y', ok: null, extra: [] };
  for (const type of ['grown', 'retry', 'shut']) {
    for (const s of STATES) assert.doesNotThrow(() => nextFlow(s, { type, ...odd }), `${type} ${JSON.stringify(s)}`);
  }
  assert.doesNotThrow(() => nextFlow(CLOSED, { type: 'close', motion: false, name: 5, seq: 'y' }));
  assert.doesNotThrow(() => nextFlow(CLOSED, { type: 'answer', seq: 1, ok: true, name: 5, motion: 'x' }));
  assert.doesNotThrow(() => nextFlow(CLOSED, { type: 'open', name: 'ada', motion: true, seq: 'y', ok: 3 }));
  assert.doesNotThrow(() => nextFlow({ ...CLOSED, extra: 1 }, EVENTS.grown));
});

test('S6, S7: a new answer each time; the state and event are left as they were', () => {
  for (const s of STATES) {
    for (const e of Object.values(EVENTS)) {
      const sCopy = structuredClone(s);
      const eCopy = structuredClone(e);
      const step = nextFlow(s, e);
      assert.deepEqual(s, sCopy);
      assert.deepEqual(e, eCopy);
      assert.notEqual(step.state, s);
      assert.deepEqual(Object.keys(step).sort(), ['after', 'load', 'paint', 'state']);
      assert.deepEqual(Object.keys(step.state).sort(), ['data', 'name', 'phase', 'seq']);
      assert.deepEqual(nextFlow(s, e), step);
    }
  }
  assert.notEqual(startFlow(), startFlow());
});

test('S1, S3, S5: at the largest safe seq an open or a retry is refused; every other step still works', () => {
  const top = Number.MAX_SAFE_INTEGER;
  const closed = { ...CLOSED, seq: top };
  assert.throws(() => nextFlow(closed, { type: 'open', name: 'ada', motion: false }), RangeError);
  assert.throws(() => nextFlow(state('open', 'failed', top), EVENTS.retry), RangeError);
  assert.throws(() => nextFlow(state('opening', 'failed', top), EVENTS.retry), RangeError);
  // the steps that ask for no load keep the same seq, at the top too
  assert.deepEqual(nextFlow(state('open', 'loading', top), { type: 'answer', seq: top, ok: true }).state,
    state('open', 'ready', top));
  assert.deepEqual(nextFlow(state('open', 'ready', top), EVENTS.retry).state, state('open', 'ready', top));
  assert.equal(nextFlow(state('open', 'ready', top), { type: 'close', motion: false }).state.phase, 'closing');
  assert.deepEqual(nextFlow(state('closing', 'ready', top), EVENTS.shut).state, closed);
  // one below the top: the last load there is, and its state goes on as any other
  const last = nextFlow({ ...CLOSED, seq: top - 1 }, { type: 'open', name: 'ada', motion: false });
  assert.deepEqual([last.state.seq, last.load.seq], [top, top]);
  assert.equal(nextFlow(last.state, { type: 'close', motion: false }).state.phase, 'closing');
  // a refused step leaves the state as it was
  const before = structuredClone(closed);
  assert.throws(() => nextFlow(closed, { type: 'open', name: 'ada', motion: true }), RangeError);
  assert.deepEqual(closed, before);
});
