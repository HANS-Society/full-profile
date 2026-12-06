# FP-V1: Verify the profile on the page

| | |
|---|---|
| Kind | verify |
| Worth | 34,000 UBAI |
| Time limit | 5 hours |
| Allowed paths | new files under `tests/attack/FP-V1/`; reports `findings/FP-V1-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FP-V1-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: <the key of the merged task whose work it breaks>
    Test: tests/attack/FP-V1/FP-V1-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Check the whole page against every clause of `SPEC.md`, after the five build tasks and the fixes of the attack round, as
section 8 lists (look at the page; the task file's step 5 says how to open it; its path is `/site/`): the page works end
to end with the five pieces (each of the six members in both lists, from the card and from a press, and `ghost_7`; the
keyboard; touch; a press on the backdrop; Try again on `zed`; `a_very_long_name_020` closed while it loads and `ada`
opened at once; reduced motion; a window 320 pixels wide and one 1440 wide), every D and M rule against
`/site/profile/sample.html` and `reference/`, the files no task changes are as they were, K1 to K9 still hold, and no
fix broke a clause that held before.

Design pass. A broken design rule is a finding like any other. Where a test can show it (the K rules of
`profile.css`, the exact form of the markup, the badge wall, the state machine, the geometry, what `mount.js` does
through the stand-in page), the finding needs a test that fails on `main`. Where only the eye can show it (the D and M
rules: a passport that jumps at the end of its grow, a tile that does not slide out from behind it, text that clips or
overlaps, a number that counts up twice, a part that blinks, a lean that sticks, anything that moves under reduced
motion, a page behind that scrolls or moves, a target under 44 pixels on a phone), the finding gives `## Steps`
instead: the browser and the window size, what to do, what you see, and the clause it breaks.
