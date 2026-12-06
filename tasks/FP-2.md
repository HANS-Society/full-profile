# FP-2: The badge wall

| | |
|---|---|
| Kind | build |
| Worth | 26,000 UBAI |
| Time limit | 3 hours |
| Depends on | none |
| Allowed paths | `site/profile/badges.js`, `tests/unit/badges.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/badges.test.mjs` |

Build `badgeWall` and `wallMarkup` in `site/profile/badges.js`, as section 4 of `SPEC.md` describes. Add your own
tests in `tests/unit/badges.test.mjs`.

All twelve badges, always: the earned ones first, in the card's order, with their tier and what the next tier needs;
then the others in the fixed order, each with its one line and, when the record has a count for it, a progress bar
(`7 of 10`, its fill in steps of 5%, rounded down). `facts/` is profile-facts, graded and read only: the shapes of
`badges`, `earned` and `ahead` come from there. Check the types of all three keys before any value, and refuse a record
whose card and `earned` disagree (E1).

The walls in `site/profile/sample.html` are `wallMarkup` of each answered profile, byte for byte (W12).
