# FP-1: The record, the words and the markup

| | |
|---|---|
| Kind | build |
| Worth | 52,000 UBAI |
| Time limit | 5 hours |
| Depends on | none |
| Allowed paths | `site/profile/words.js`, `tests/unit/words.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/words.test.mjs` |

Build `agoWords`, `profileWords`, `skeletonMarkup`, `frameMarkup` and `tileMarkup` in `site/profile/words.js`, as
sections 1 to 3 of `SPEC.md` describe. Add your own tests in `tests/unit/words.test.mjs`.

The record is the passport card's record plus what profile-facts gives (section 2). Check the card's rules first, with
the supplied `passportWords`, then the types, then the values, every entry of a list before the next rule (B8a). Invent
no fact: every number and word comes from the record, the fixed words of section 3 or the clock the page hands in.

The markup is compared as one whole string, so write W6 to W10 exactly: every element, class and attribute in its
order, and nothing between tags. `site/profile/sample.html` holds HANS's hand-written profiles for six members (four
answered, one loading, one failed), and your markup must match them (W12). A member's own text (an agent's name, a
feed line) never goes into the markup: it gets an empty place with a `data-text` name, filled later as text (W11).
