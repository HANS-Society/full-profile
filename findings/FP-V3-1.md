Kind: bug
Severity: medium
Rule: N9 sends a public close() through the flow. S5 accepts close during opening and N11 schedules the shut.
Target: FP-5
Test: tests/attack/FP-V3/FP-V3-1.test.mjs

When the page cancels an open from its ask callback, close() throws TypeError back into that callback. Statements
after close() consequently do not run. The outer open() catches the exception as an ask failure, so code that only
checks whether open() threw misses the defect.

The flow is already opening when ask runs, but the dialog has yet to be created. The close paint tries to find the
passport in that missing dialog to reset its lean. This happens before it checks reduced motion. The outer open paint
then continues, creates a dialog and starts the load even though the flow is closing.

The shut timer was set before the failed paint. At its deadline (300 ms with motion, 0 with reduced motion), the
dialog is removed, the original overflow and focus return, and another mount can open. The regression checks both
modes and that handoff, then checks the separate outcome at the page’s call to close().
