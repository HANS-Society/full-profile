// FP-4 builds this (tasks/FP-4.md). Keep the exports as they are: the four numbers are the spec's (G1).

export const GROW_MS = 420;
export const CLOSE_MS = 300;
export const COUNT_MS = 900;
export const PHONE_BELOW = 720;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function needType(valid, what) {
  if (!valid) throw new TypeError('Invalid type for ' + what);
}

function needValue(valid, what) {
  if (!valid) throw new RangeError('Invalid value for ' + what);
}

/** G2: a record with the numbers left, top, width and height. */
function isBox(value) {
  return isRecord(value) && isNumber(value.left) && isNumber(value.top) && isNumber(value.width)
    && isNumber(value.height);
}

/** The move that puts the box `to` where the box `from` is (SPEC.md G2 to G4): { x, y, s }, or null. */
export function flip(from, to) {
  needType(from === null || isBox(from), 'from');
  needType(isBox(to), 'to');
  needValue(from === null || (from.width >= 0 && from.height >= 0), 'from size');
  needValue(to.width > 0 && to.height > 0, 'to size');
  if (from === null || from.width === 0 || from.height === 0) return null;
  const x = Math.round(from.left + from.width / 2 - (to.left + to.width / 2));
  const y = Math.round(from.top + from.height / 2 - (to.top + to.height / 2));
  const s = Math.round((from.width / to.width) * 10000) / 10000;
  return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y, s: Math.min(4, Math.max(0.01, s)) };
}

/** The number a count-up shows `ms` after it started (SPEC.md G5). */
export function countAt(target, ms) {
  needType(isNumber(target), 'target');
  needType(isNumber(ms), 'ms');
  needValue(Number.isSafeInteger(target) && target >= 0, 'target');
  const p = Math.min(1, Math.max(0, ms / COUNT_MS));
  if (p === 1) return target;
  const shown = Math.round(target * (1 - (1 - p) ** 3));
  return shown === 0 ? 0 : shown;
}

/** 'sheet' for a phone's window, 'split' for a wider one (SPEC.md G6). */
export function layoutFor(width) {
  needType(isNumber(width), 'width');
  needValue(width >= 0, 'width');
  return width < PHONE_BELOW ? 'sheet' : 'split';
}
