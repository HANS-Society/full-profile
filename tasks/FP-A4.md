# FP-A4: Attack the steps and the geometry

| | |
|---|---|
| Kind | attack |
| Target | FP-4 |
| Worth | 6,000 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/FP-4/`; reports `findings/FP-A4-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FP-A4-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: FP-4
    Test: tests/attack/FP-4/FP-A4-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break FP-4's `flow.js` and `flip.js` against section 6 of `SPEC.md`: what the public tests do not try. Every cell of
S5's table, including the ones that do nothing; a state that breaks S3 in two ways at once; an event with keys of
another type; a `seq` at its edges; `flip` with boxes far apart, of a tiny or a huge size, with halves that round
either way, and a `-0`; `countAt` at the edges of its time and with a large target; `layoutFor` around 720; and
arguments changed by the call are where a mistake would show.

Design pass. A broken design rule is a finding like any other. Where a test can show it (the K rules of
`profile.css`, the exact form of the markup, the badge wall, the state machine, the geometry, what `mount.js` does
through the stand-in page), the finding needs a test that fails on `main`. Where only the eye can show it (the D and M
rules: a passport that jumps at the end of its grow, a tile that does not slide out from behind it, text that clips or
overlaps, a number that counts up twice, a part that blinks, a lean that sticks, anything that moves under reduced
motion, a page behind that scrolls or moves, a target under 44 pixels on a phone), the finding gives `## Steps`
instead: the browser and the window size, what to do, what you see, and the clause it breaks.
