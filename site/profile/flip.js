// FP-4 builds this (tasks/FP-4.md). Keep the exports as they are: the four numbers are the spec's (G1).

export const GROW_MS = 420;
export const CLOSE_MS = 300;
export const COUNT_MS = 900;
export const PHONE_BELOW = 720;

/** The move that puts the box `to` where the box `from` is (SPEC.md G2 to G4): { x, y, s }, or null. */
export function flip(from, to) {
  throw new Error(`not built yet: ${typeof from}, ${typeof to}`);
}

/** The number a count-up shows `ms` after it started (SPEC.md G5). */
export function countAt(target, ms) {
  throw new Error(`not built yet: ${typeof target}, ${typeof ms}`);
}

/** 'sheet' for a phone's window, 'split' for a wider one (SPEC.md G6). */
export function layoutFor(width) {
  throw new Error(`not built yet: ${typeof width}`);
}
