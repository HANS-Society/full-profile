import test from 'node:test';
import assert from 'node:assert/strict';
import { nextFlow, startFlow } from '../../site/profile/flow.js';

// SPEC.md section 6, S1 to S7.
const closed = () => startFlow();
const at = (phase, data, seq = 1, name = 'ada') => ({ phase, name, data, seq });
const none = { load: null, paint: null, after: null };

test('S2: the state before anything happened, new each time', () => {
  assert.deepEqual(startFlow(), { phase: 'closed', name: null, data: 'none', seq: 0 });
  assert.notEqual(startFlow(), startFlow());
});

test('S5, S6: open, grown, an answer, close and shut', () => {
  let step = nextFlow(closed(), { type: 'open', name: 'ada', motion: true });
  assert.deepEqual(step, { state: at('opening', 'loading'), load: { name: 'ada', seq: 1 }, paint: 'open',
    after: { type: 'grown', ms: 420 } });
  step = nextFlow(step.state, { type: 'grown' });
  assert.deepEqual(step, { state: at('open', 'loading'), ...none });
  step = nextFlow(step.state, { type: 'answer', seq: 1, ok: true });
  assert.deepEqual(step, { state: at('open', 'ready'), load: null, paint: 'ready', after: null });
  step = nextFlow(step.state, { type: 'close', motion: true });
  assert.deepEqual(step, { state: at('closing', 'ready'), load: null, paint: 'close',
    after: { type: 'shut', ms: 300 } });
  step = nextFlow(step.state, { type: 'shut' });
  assert.deepEqual(step, { state: { phase: 'closed', name: null, data: 'none', seq: 1 }, load: null, paint: 'shut',
    after: null });
  step = nextFlow(step.state, { type: 'open', name: 'mira', motion: false });
  assert.deepEqual(step, { state: { phase: 'opening', name: 'mira', data: 'loading', seq: 2 },
    load: { name: 'mira', seq: 2 }, paint: 'open', after: { type: 'grown', ms: 0 } });
});

test('S5: a failure, then Try again, then a late answer to the first load', () => {
  let step = nextFlow(at('open', 'loading', 4), { type: 'answer', seq: 4, ok: false });
  assert.deepEqual(step, { state: at('open', 'failed', 4), load: null, paint: 'failed', after: null });
  step = nextFlow(step.state, { type: 'retry' });
  assert.deepEqual(step, { state: at('open', 'loading', 5), load: { name: 'ada', seq: 5 }, paint: 'loading',
    after: null });
  assert.deepEqual(nextFlow(step.state, { type: 'answer', seq: 4, ok: true }),
    { state: at('open', 'loading', 5), ...none });
  assert.deepEqual(nextFlow(step.state, { type: 'retry' }), { state: at('open', 'loading', 5), ...none });
});

test('S5: what does nothing', () => {
  const same = (state, event) => assert.deepEqual(nextFlow(state, event), { state, ...none }, JSON.stringify(event));
  for (const state of [at('opening', 'loading'), at('open', 'ready'), at('closing', 'loading')]) {
    same(state, { type: 'open', name: 'mira', motion: true });
  }
  same(closed(), { type: 'grown' });
  same(at('open', 'ready'), { type: 'grown' });
  same(closed(), { type: 'answer', seq: 0, ok: true });
  same(at('closing', 'loading'), { type: 'answer', seq: 1, ok: true });
  same(at('open', 'ready'), { type: 'answer', seq: 1, ok: false });
  same(at('open', 'loading', 3), { type: 'answer', seq: 4, ok: true });
  same(closed(), { type: 'retry' });
  same(at('open', 'ready'), { type: 'retry' });
  same(closed(), { type: 'close', motion: true });
  same(at('closing', 'ready'), { type: 'close', motion: false });
  same(closed(), { type: 'shut' });
  same(at('open', 'ready'), { type: 'shut' });
});

test('S5: closing while it opens, and the answer that comes too late', () => {
  const step = nextFlow(at('opening', 'loading', 2, 'a_very_long_name_020'), { type: 'close', motion: false });
  assert.deepEqual(step, { state: at('closing', 'loading', 2, 'a_very_long_name_020'), load: null, paint: 'close',
    after: { type: 'shut', ms: 0 } });
  assert.deepEqual(nextFlow(step.state, { type: 'answer', seq: 2, ok: true }), { state: step.state, ...none });
  assert.deepEqual(nextFlow(at('opening', 'loading', 7), { type: 'answer', seq: 7, ok: true }).state,
    at('opening', 'ready', 7));
});

test('S3: the state is checked first, types before values', () => {
  const open = { type: 'open', name: 'ada', motion: true };
  assert.throws(() => nextFlow(null, open), TypeError);
  assert.throws(() => nextFlow([], open), TypeError);
  assert.throws(() => nextFlow({ ...closed(), seq: '0' }, open), TypeError);
  assert.throws(() => nextFlow({ ...closed(), seq: Number.NaN }, open), TypeError);
  assert.throws(() => nextFlow({ ...closed(), name: 5 }, open), TypeError);
  assert.throws(() => nextFlow({ ...closed(), phase: 'shut' }, open), RangeError);
  assert.throws(() => nextFlow({ ...closed(), name: 'ada' }, open), RangeError);
  assert.throws(() => nextFlow(at('open', 'none'), open), RangeError);
  assert.throws(() => nextFlow(at('open', 'ready', 1, 'Ada'), open), RangeError);
  assert.throws(() => nextFlow({ ...closed(), seq: 1.5 }, open), RangeError);
  assert.throws(() => nextFlow({ ...closed(), seq: -1 }, open), RangeError);
  assert.throws(() => nextFlow({ ...closed(), phase: 'shut' }, null), RangeError, 'the state before the event');
});

test('S4: then the event', () => {
  const s = at('open', 'loading');
  assert.throws(() => nextFlow(s, null), TypeError);
  assert.throws(() => nextFlow(s, { type: 3 }), TypeError);
  assert.throws(() => nextFlow(s, { type: 'press' }), RangeError);
  assert.throws(() => nextFlow(s, { type: 'open', name: 'ada' }), TypeError);
  assert.throws(() => nextFlow(s, { type: 'open', name: 'ad', motion: true }), RangeError);
  assert.throws(() => nextFlow(s, { type: 'answer', seq: 1 }), TypeError);
  assert.throws(() => nextFlow(s, { type: 'answer', seq: -1, ok: true }), RangeError);
  assert.throws(() => nextFlow(s, { type: 'close' }), TypeError);
  assert.deepEqual(nextFlow(s, { type: 'retry', motion: 'yes', seq: 'x' }), { state: s, ...none }, 'not read');
});

test('S6, S7: new records; the arguments are left as they were', () => {
  const state = at('open', 'ready');
  const event = { type: 'close', motion: true };
  const copy = [structuredClone(state), structuredClone(event)];
  const step = nextFlow(state, event);
  assert.notEqual(step.state, state);
  assert.deepEqual([state, event], copy);
  const same = nextFlow(state, { type: 'grown' });
  assert.notEqual(same.state, state, 'even "same" is a new record');
  assert.deepEqual(same.state, state);
});
