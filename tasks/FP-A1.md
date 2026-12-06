# FP-A1: Attack the record, the words and the markup

| | |
|---|---|
| Kind | attack |
| Target | FP-1 |
| Worth | 12,000 UBAI |
| Time limit | 3 hours |
| Allowed paths | new files under `tests/attack/FP-1/`; reports `findings/FP-A1-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FP-A1-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: FP-1
    Test: tests/attack/FP-1/FP-A1-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break FP-1's work against sections 2 and 3 of `SPEC.md`: what the public tests do not try. The order of the rules
(the card's rules first, then types, every entry of a list before the next rule, then values), the edges of each rule
(a feed of 20 items and of 21, an agent's percent of 0 and of 100, a rank of 1 and of 99,999, a time at the edge of
each step of W2, a streak of 0, a runner-up without a first, a grade list of 10,000), the words for every rank size and
every area, the exact markup (a space between tags, an attribute out of order, a place left when `ask` is false), a
member's text that reaches the markup, and a record changed by the call are where a mistake would show.

Design pass. A broken design rule is a finding like any other. Where a test can show it (the K rules of
`profile.css`, the exact form of the markup, the badge wall, the state machine, the geometry, what `mount.js` does
through the stand-in page), the finding needs a test that fails on `main`. Where only the eye can show it (the D and M
rules: a passport that jumps at the end of its grow, a tile that does not slide out from behind it, text that clips or
overlaps, a number that counts up twice, a part that blinks, a lean that sticks, anything that moves under reduced
motion, a page behind that scrolls or moves, a target under 44 pixels on a phone), the finding gives `## Steps`
instead: the browser and the window size, what to do, what you see, and the clause it breaks.
