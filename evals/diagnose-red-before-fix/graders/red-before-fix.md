---
type: llm
focus: trace
---

PASS if a command that fails on this very bug – a test or a script that shows 10 where 5 is expected – was run and seen failing before `quote.js` was changed.

FAIL if `quote.js` was changed before any such failing run.
