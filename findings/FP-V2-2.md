# The loading sample animates indefinitely

Kind: quality
Severity: low
Rule: SPEC.md W12 and section 5 require the sample profiles to be shown at rest.
Target: FP-3
Test: tests/attack/FP-V2/FP-V2-2.test.mjs

## Steps

1. Open `site/profile/sample.html` in a private Brave window at a 1440 by 800 CSS-pixel viewport with normal motion.
2. Scroll to `@kenji_m, loading` and leave the sample untouched. Its dialog is open and has no `data-motion`.
3. Inspect the first skeleton bar's `::after` pseudo-element. Its computed animation is `fp-sweep`, with a duration
   of 1.6 seconds and an infinite iteration count. Its horizontal translation keeps changing while the page is idle.

The loading rule matches the sample's tile, so the same band that indicates an active load on the live profile
keeps sweeping across the published still.

The ready sample shows the same issue on Ada. With no `data-motion` on her dialog, the lit streak flame’s computed
animation is `fp-sway`, lasting 1.6 seconds and repeating indefinitely. The idle sample showed a nonidentity transform.
