// FP-4 builds this (tasks/FP-4.md). Keep the exports as they are.
import { CLOSE_MS, GROW_MS } from './flip.js';

const PHASES = ['closed', 'opening', 'open', 'closing'];
const DATA = ['none', 'loading', 'ready', 'failed'];
const TYPES = ['open', 'grown', 'answer', 'retry', 'close', 'shut'];

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

/** B8d: /^[a-z0-9_]{3,20}$/, checked by hand so that no RegExp state changes (B8c). */
function isName(value) {
  if (typeof value !== 'string' || value.length < 3 || value.length > 20) return false;
  for (let i = 0; i < value.length; i += 1) {
    const c = value[i];
    if (!((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c === '_')) return false;
  }
  return true;
}

function needType(valid, what) {
  if (!valid) throw new TypeError('Invalid type for ' + what);
}

function needValue(valid, what) {
  if (!valid) throw new RangeError('Invalid value for ' + what);
}

/** S3: the state, its types, then its values. */
function checkState(state) {
  needType(isRecord(state), 'state');
  const { phase, name, data, seq } = state;
  needType(typeof phase === 'string', 'phase');
  needType(name === null || typeof name === 'string', 'name');
  needType(typeof data === 'string', 'data');
  needType(isNumber(seq), 'seq');
  needValue(PHASES.includes(phase), 'phase');
  needValue(DATA.includes(data), 'data');
  needValue(phase === 'closed' ? name === null && data === 'none' : isName(name) && data !== 'none', 'name and data');
  needValue(isCount(seq), 'seq');
}

/** S4: the event, its type, then the keys its type reads. */
function checkEvent(event) {
  needType(isRecord(event) && typeof event.type === 'string', 'event');
  const { type } = event;
  needValue(TYPES.includes(type), 'event type');
  if (type === 'open') needType(typeof event.name === 'string' && typeof event.motion === 'boolean', 'open');
  if (type === 'answer') needType(isNumber(event.seq) && typeof event.ok === 'boolean', 'answer');
  if (type === 'close') needType(typeof event.motion === 'boolean', 'close');
  if (type === 'open') needValue(isName(event.name), 'open name');
  if (type === 'answer') needValue(isCount(event.seq), 'answer seq');
}

/** The state before anything happened (SPEC.md S2). */
export function startFlow() {
  return { phase: 'closed', name: null, data: 'none', seq: 0 };
}

/** The next state and what the page must do (SPEC.md S3 to S7): { state, load, paint, after }. */
export function nextFlow(state, event) {
  checkState(state);
  checkEvent(event);
  const { phase, name, data, seq } = state;
  const result = (next, paint = null, load = false, after = null) => ({
    state: next,
    load: load ? { name: next.name, seq: next.seq } : null,
    paint,
    after,
  });
  const same = () => result({ phase, name, data, seq });
  // S1: seq grows by one for each load and never goes back; past the largest safe count no load can be named, so
  // that open or retry is refused (S3's RangeError for seq) instead of returning a state no step could take again.
  const grown = () => {
    needValue(isCount(seq + 1), 'seq');
    return seq + 1;
  };
  const live = phase === 'opening' || phase === 'open';
  switch (event.type) {
    case 'open':
      if (phase !== 'closed') return same();
      return result({ phase: 'opening', name: event.name, data: 'loading', seq: grown() }, 'open', true,
        { type: 'grown', ms: event.motion ? GROW_MS : 0 });
    case 'grown':
      if (phase !== 'opening') return same();
      return result({ phase: 'open', name, data, seq });
    case 'answer': {
      if (!live || data !== 'loading' || event.seq !== seq) return same();
      const word = event.ok ? 'ready' : 'failed';
      return result({ phase, name, data: word, seq }, word);
    }
    case 'retry':
      if (!live || data !== 'failed') return same();
      return result({ phase, name, data: 'loading', seq: grown() }, 'loading', true);
    case 'close':
      if (!live) return same();
      return result({ phase: 'closing', name, data, seq }, 'close', false,
        { type: 'shut', ms: event.motion ? CLOSE_MS : 0 });
    default:
      if (phase !== 'closing') return same();
      return result({ phase: 'closed', name: null, data: 'none', seq }, 'shut');
  }
}
