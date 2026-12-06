# FP-5: The profile on a page

| | |
|---|---|
| Kind | build |
| Worth | 52,000 UBAI |
| Time limit | 6 hours |
| Depends on | FP-1, FP-2, FP-3, FP-4 |
| Allowed paths | `site/profile/mount.js`, `tests/unit/mount.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/mount.test.mjs` |

Build `mountProfile` in `site/profile/mount.js`, as section 7 of `SPEC.md` describes, from the four merged pieces:
the words and the markup (FP-1), the badge wall (FP-2), the look of `profile.css` (FP-3), and the flow and the geometry
(FP-4), with the supplied passport card. Add your own tests in `tests/unit/mount.test.mjs`, driven through the stand-in
page `tests/public/fake-dom.mjs` (`makeStage`), which has exactly the DOM of N2 and a clock you move.

The profile is a real dialog: `showModal()`, the focus held inside, and back on the member when it closes. Feed every
event to `nextFlow` and do what its answer says, in N11's order; never decide a step yourself. Write markup only with
the four functions N7 names, and a member's text only as text.

Then look at the page (the task file's step 5 says how to open it): its path is `/site/`. Open every member of both
lists from a press on their name or picture and from the card's Full profile button, `ghost_7`, the keyboard (Tab,
Enter, Tab inside, Esc), touch (a phone, or the browser's device mode), Try again on `zed`, `a_very_long_name_020`
closed while it loads, reduced motion, and a window 320 pixels wide.
