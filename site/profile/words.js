// FP-1 builds this (tasks/FP-1.md). Keep the exports as they are.

/** How long ago a time was, at the page's clock (SPEC.md W2). */
export function agoWords(at, now) {
  throw new Error(`not built yet: ${typeof at}, ${typeof now}`);
}

/** The words of the profile's tile (SPEC.md W1, W3 to W5). */
export function profileWords(record, options) {
  throw new Error(`not built yet: ${typeof record}, ${typeof options}`);
}

/** The tile while it loads, and when it failed (SPEC.md W7). */
export function skeletonMarkup() {
  throw new Error('not built yet');
}

/** The dialog's content when it opens (SPEC.md W6). */
export function frameMarkup(member, options) {
  throw new Error(`not built yet: ${typeof member}, ${typeof options}`);
}

/** The tile with the member's profile (SPEC.md W8 to W10). */
export function tileMarkup(record, options) {
  throw new Error(`not built yet: ${typeof record}, ${typeof options}`);
}
