# FP-3: The look and the motion

| | |
|---|---|
| Kind | build |
| Worth | 65,000 UBAI |
| Time limit | 7 hours |
| Depends on | none |
| Allowed paths | `site/profile/profile.css`, `tests/unit/css.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/css.test.mjs` |

Style the profile in `site/profile/profile.css`, as section 5 of `SPEC.md` describes. Add your own tests in
`tests/unit/css.test.mjs` (read the file as text, as the public test does).

Start from `site/profile/sample.html`, which holds the finished markup of six profiles at rest (the task file's step 5
says how to open it), and from `reference/`, HANS's pictures of it on a desktop and a phone, answered, quiet, loading
and failed. The passport card's own look stays `card.css`'s: you style its place, never the card.

The K rules are tested. The D rules (the look) and the M rules (the motion) are graded by eye, one by one, so look at
the page (the task file's step 5 says how to open it): open a profile from a card and from a name, on a wide window and
one 320 pixels wide, with reduced motion on and off, and watch the grow, the slide, the stagger, the count, the pops,
the flame, the sweep, the lean and the close. The profile is meant to feel alive, like a game, and nothing may jump or
blink (M11).
