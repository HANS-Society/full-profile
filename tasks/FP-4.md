# FP-4: The steps and the geometry

| | |
|---|---|
| Kind | build |
| Worth | 26,000 UBAI |
| Time limit | 3 hours |
| Depends on | none |
| Allowed paths | `site/profile/flow.js`, `site/profile/flip.js`, `tests/unit/flow.test.mjs`, `tests/unit/flip.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/flow.test.mjs`, `tests/public/flip.test.mjs` |

Build `startFlow` and `nextFlow` in `site/profile/flow.js`, and `flip`, `countAt` and `layoutFor` in
`site/profile/flip.js`, as section 6 of `SPEC.md` describes. Add your own tests in `tests/unit/flow.test.mjs` and
`tests/unit/flip.test.mjs`. Keep the four constants of `flip.js` as they are.

The flow is a pure state machine: S5's table is the whole of it, cell by cell. A second open while one is open does
nothing, an answer to an older load or one that comes while closing does nothing, and closing always ends. `flip` is the
move that puts the big passport over the box it grows from (G3 has worked answers, with their rounding). Check the
types of every argument before any value (B8a), and never change what you are given.
