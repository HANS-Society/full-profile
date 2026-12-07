Kind: bug
Severity: medium
Rule: N3 permits one profile at a time. N4, N9 and N12 assign and restore the document’s scroll lock.
Target: FP-F7
Test: tests/attack/FP-V2/FP-V2-1.test.mjs

With two mounted profile controllers, Ada’s ask callback opens Mira using the second controller,
then returns null. Both controllers accept. The first has begun opening but has no dialog in the body when the second
checks. Mira’s dialog is inserted first, then Ada’s. Removing Mira restores scrolling while Ada is still open.
Removing Ada restores her saved value, hidden, leaving the original scrollable page locked after both dialogs are gone.

The earlier regression calls the second controller after the first open returns. This one calls it from the N1/N4
page hook before the first dialog has been appended.
