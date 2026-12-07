Kind: bug
Severity: low
Rule: SPEC.md N9 returns focus to the element focused when open was called if no trigger was given.
Target: FP-5
Test: tests/attack/FP-V3/FP-V3-3.test.mjs

Focus a button and call open for Ada without a trigger. In the member lookup, move focus to a second button on the
same page before returning Ada's valid member record. Close the dialog. Focus returns to the second button even
though the original opener is still attached.

The controller saves document.activeElement after member(name) returns. The ordinary lookup returns focus to the
opener, and an explicit trigger still takes priority. The original FP-5 implementation already captured focus in
this order.
