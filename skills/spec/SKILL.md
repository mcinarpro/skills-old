---
name: spec
description: Write what was decided in this conversation as one short issue, labelled spec. No interview, no code.
disable-model-invocation: true
argument-hint: "[title]"
---

Write the conversation as one issue. Do not interview: an open question goes back to the user, or to `/mehmetcinar-skills:grill`.

## 1. Write

```markdown
## Problem

<what is wrong today, for the person who uses it>

## Solution

<what they will be able to do>

## Decisions

- <a decision taken, with its reason when it is not obvious>

## Checks

- <how one will know it works: what is tested, and where>

## Out of scope

- <what was left out on purpose>
```

- The glossary's terms. No file path, no code: they go stale.
- A line that changes nothing for the one who builds goes.
- Longer than a screen: it is two specs. Write the first, name the second.

## 2. Show, then publish

- Show the draft. Publish on the user's yes.
- One issue, labelled `spec`. Never `ready`: a spec is cut into tickets, not built as one.
- No `spec` label: `gh api -X POST repos/<owner>/<repo>/labels -f name=spec -f color=5319e7 -f description="What was decided: to cut into tickets"`.
- It came from a raw issue: name it in the body – `From #<n>` – then close it with a line that names the spec.
- Report the issue's number. Next: `/mehmetcinar-skills:tickets <number>`.
