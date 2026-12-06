// FP-4 builds this (tasks/FP-4.md). Keep the exports as they are.

/** The state before anything happened (SPEC.md S2). */
export function startFlow() {
  throw new Error('not built yet');
}

/** The next state and what the page must do (SPEC.md S3 to S7): { state, load, paint, after }. */
export function nextFlow(state, event) {
  throw new Error(`not built yet: ${typeof state}, ${typeof event}`);
}
