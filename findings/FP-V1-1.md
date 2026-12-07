# mount.js reads tagName and classList from the page's elements, which N2 does not give it

Kind: bug
Severity: low
Rule: SPEC.md N2: "mount.js uses only what this list names" (an element's tagName and classList are not on it)
Target: FP-F5
Test: tests/attack/FP-V1/FP-V1-1.test.mjs

The fix of FP-A5-2 (FP-F5) added `shownElsewhere()` to `site/profile/mount.js`, so that a second mount opens nothing
while another mount's profile is shown:

    [...document.body.children].some((e) => e !== dialog && e.tagName === 'DIALOG'
      && e.classList.contains('fp') && e.open)

`open()` runs it on every call, over every element the page has in its body. N2 lists the only DOM features mount.js
may use, and for an element they are `getAttribute`, `setAttribute`, `removeAttribute`, `hasAttribute`, `style`,
`innerHTML`, `textContent`, `children`, `parentElement`, `appendChild`, `remove()`, `contains`, `closest`,
`querySelector`, `querySelectorAll`, `getBoundingClientRect`, `focus`, `addEventListener` and `removeEventListener`
(and `showModal`, `close` and `open` for a dialog). `tagName` and `classList` are not on the list. N2 also says what a
stand-in page that keeps to the list does with anything else: reading it gives `undefined`. On such a page
`e.tagName === 'DIALOG'` is never true, so the rule FP-F5 added never holds: two mounts can show two profiles at once,
and the first one to close puts the body's `overflow` back while the other is still open (what FP-A5-2 was about).
`tests/public/fake-dom.mjs` happens to answer `tagName` and `classList` (the passport card's mount uses them), so the
public and unit tests do not see it. The same check can be written with the list alone, for example
`e !== dialog && e.open && e.getAttribute('class') === 'fp'`.

The test opens a profile on the stand-in page with a `main` and a closed `dialog class="fp"` in the body, and records
every read mount.js makes on those elements (taken from `document.body.children`). It fails on `main` with
`mount.js reads tagName and classList from the page's elements`.
