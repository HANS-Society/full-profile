# FP-A5: Attack the profile on the page

| | |
|---|---|
| Kind | attack |
| Target | FP-5 |
| Worth | 12,000 UBAI |
| Time limit | 3 hours |
| Allowed paths | new files under `tests/attack/FP-5/`; reports `findings/FP-A5-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FP-A5-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: FP-5
    Test: tests/attack/FP-5/FP-A5-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break FP-5's `mount.js` against section 7 of `SPEC.md`, through the stand-in page and on the page at `/site/` (look at
the page; the task file's step 5 says how to open it). Where a mistake would show: a second open while one is open or
closing, an answer that comes late or after `destroy()`, a load that throws or answers with another member, Try again
pressed twice, a close in the middle of the grow, a trigger that left the page, the focus when the profile closes, a
listener or a timer left behind, the page behind that scrolls or can be reached, a lean that stays after the pointer
left, a count that runs twice or under reduced motion, and any markup or text written from anything but N7's sources.

Design pass. A broken design rule is a finding like any other. Where a test can show it (the K rules of
`profile.css`, the exact form of the markup, the badge wall, the state machine, the geometry, what `mount.js` does
through the stand-in page), the finding needs a test that fails on `main`. Where only the eye can show it (the D and M
rules: a passport that jumps at the end of its grow, a tile that does not slide out from behind it, text that clips or
overlaps, a number that counts up twice, a part that blinks, a lean that sticks, anything that moves under reduced
motion, a page behind that scrolls or moves, a target under 44 pixels on a phone), the finding gives `## Steps`
instead: the browser and the window size, what to do, what you see, and the clause it breaks.
