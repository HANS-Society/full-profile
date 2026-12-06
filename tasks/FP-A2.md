# FP-A2: Attack the badge wall

| | |
|---|---|
| Kind | attack |
| Target | FP-2 |
| Worth | 6,000 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/FP-2/`; reports `findings/FP-A2-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FP-A2-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: FP-2
    Test: tests/attack/FP-2/FP-A2-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break FP-2's `badges.js` against section 4 of `SPEC.md`: what the public tests do not try. The order of the twelve
(earned first in the card's order, then the fixed order), a tier's words, a badge with tiers at its last tier, a count
of 0 and one just under the next tier, the fill at every step of 5% and its rounding, counts with commas, a card and an
`earned` list that disagree, the types of all three keys before any value, and the exact markup of a cell with and
without a bar are where a mistake would show.

Design pass. A broken design rule is a finding like any other. Where a test can show it (the K rules of
`profile.css`, the exact form of the markup, the badge wall, the state machine, the geometry, what `mount.js` does
through the stand-in page), the finding needs a test that fails on `main`. Where only the eye can show it (the D and M
rules: a passport that jumps at the end of its grow, a tile that does not slide out from behind it, text that clips or
overlaps, a number that counts up twice, a part that blinks, a lean that sticks, anything that moves under reduced
motion, a page behind that scrolls or moves, a target under 44 pixels on a phone), the finding gives `## Steps`
instead: the browser and the window size, what to do, what you see, and the clause it breaks.
