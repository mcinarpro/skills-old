---
name: handoff
description: Write where the work stands on its issue, so that another session can pick it up – what is done, what is left, what to watch for.
disable-model-invocation: true
argument-hint: "[what the next session is for]"
---

Write where the work stands, for a session that knows nothing of this one. One comment on the ticket's issue. No ticket: a file the user names.

- Commit and push the branch first: what is not pushed does not travel.
- Do not repeat what is written elsewhere – the issue, the spec, the diff. Point to it.
- No secret, nothing personal.
- `$ARGUMENTS` says what the next session is for: write for that.

```markdown
## Handoff – <date, time>

True when written. Check a branch, a pull request or a check before acting on it.

- **Branch:** `<branch>`, at `<commit>`
- **Done:** <what works, and how it was seen>
- **Left:** <what remains, in order>
- **Watch for:** <what was tried and failed, a trap, a decision taken and its reason>
- **Next:** <the first thing to do>
```
