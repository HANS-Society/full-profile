# FP-A3: Attack the look and the motion

| | |
|---|---|
| Kind | attack |
| Target | FP-3 |
| Worth | 15,000 UBAI |
| Time limit | 3 hours |
| Allowed paths | new files under `tests/attack/FP-3/`; reports `findings/FP-A3-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FP-A3-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: FP-3
    Test: tests/attack/FP-3/FP-A3-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break FP-3's `profile.css` against section 5 of `SPEC.md`. A K rule the public test does not catch: a selector that
reaches the page or the card, a colour by another way, a length in another unit, a transition that moves the layout, an
animation that lasts too long or never stops, motion outside the no-preference block, a width the layout changes at that
is not listed. And the D and M rules by eye, in `/site/profile/sample.html` and on the page at `/site/` (look at the
page; the task file's step 5 says how to open it): every state, the 20 character name, the 40 character agent name,
ranks and numbers at their widest, twelve badges with three pips, windows from 320 to 1440 pixels wide and from 600
high, reduced motion, the grow, the slide, the stagger, the count, the pops, the lean and the close.

Design pass. A broken design rule is a finding like any other. Where a test can show it (the K rules of
`profile.css`, the exact form of the markup, the badge wall, the state machine, the geometry, what `mount.js` does
through the stand-in page), the finding needs a test that fails on `main`. Where only the eye can show it (the D and M
rules: a passport that jumps at the end of its grow, a tile that does not slide out from behind it, text that clips or
overlaps, a number that counts up twice, a part that blinks, a lean that sticks, anything that moves under reduced
motion, a page behind that scrolls or moves, a target under 44 pixels on a phone), the finding gives `## Steps`
instead: the browser and the window size, what to do, what you see, and the clause it breaks.
