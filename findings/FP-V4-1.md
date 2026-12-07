Kind: bug
Severity: low
Rule: SPEC.md M12 requires the final numbers immediately when reduced motion is active. N7 describes the count.
Target: FP-5
Test: tests/attack/FP-V4/FP-V4-1.test.mjs

If reduced motion is already enabled when a profile becomes ready, the counters display their final values.
If the preference changes during the 900 ms count, the next frames keep writing intermediate values.
The ready paint checks the preference once when scheduling the animation. Its frame callback does not check it again.

## Steps

1. In Brave at 1440 by 800 CSS pixels, open Ada with normal motion enabled.
2. Once her first counter starts climbing towards 64, switch the browser's emulated motion preference to reduce.
3. Read its text on consecutive animation frames. The reduced-motion media query was true while the number changed
   from 7 to 10, 13 and 16, then continued to 49 after roughly 325 ms. The expected value on the first such frame is 64.
