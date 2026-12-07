Kind: bug
Severity: low
Rule: SPEC.md D14 requires every phone target to be at least 44 pixels. M3 gives the X its opening motion.
Target: FP-3
Test: tests/attack/FP-V2/FP-V2-3.test.mjs

At 320 CSS pixels wide with motion enabled, the opening animation is attached to the 44 by 44 pixel Close button.
For its first 200 milliseconds, backwards fill holds the button at a quarter turn and 0.6 scale. This reduces
the button’s transformed box to 26.4 by 26.4 CSS pixels during the delay. The 18-pixel icon is inside that button.

## Steps

1. Open the gallery in Brave with the responsive mobile viewport set to 320 by 800 CSS pixels and normal motion.
2. Pause animations in the browser before tapping Ada to open her full profile. Inspect the Close button itself.
3. The computed width and height are both 44px, the delay is 0.2s, opacity is 0, and the transform is
   `matrix(0, -0.6, 0.6, 0, 0, 0)`. That quarter-turn and scale give a transformed box of 26.4 by 26.4 CSS pixels.
4. Resume animations. Once the entrance finishes, opacity is 1 and the transform is none. The box is 44 by 44 again.

The browser observation used computed styles and the resulting dimensions. Individual hit points were not mapped.
