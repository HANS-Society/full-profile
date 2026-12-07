# The passport portrait still breathes in the sample

Kind: quality
Severity: low
Rule: SPEC.md W12 and section 5 require the six sample profiles to appear at rest.
Target: FP-F9
Test: tests/attack/FP-V3/FP-V3-2.test.mjs

The normal-motion fix stops animation in the sample's detail tile. The passport is in the adjacent side column.
Its portrait image still receives the passport stylesheet's six-second repeating `ppc-breathe` animation, which
enlarges the picture from scale 1 to 1.03 and back. The gallery sample therefore moves even when it is untouched.
The regression follows the sample's linked styles for the ready, loading and failed portraits.

## Steps

1. Open `site/profile/sample.html` in private Brave at 1440 by 800 CSS pixels. Use normal motion and leave Ada still.
2. Inspect the portrait image for Hansian #0003. Its computed animation is `ppc-breathe`, 6 seconds, infinite.
3. Read the computed transform over time. On the 300-pixel portrait, the scale changed from 1.01615 to 1.02934.
   Ada's flame and both top-three ring bands, and the loading sweep in Kenji's sample, all reported
   `animation-name: none` with a zero-second duration.
