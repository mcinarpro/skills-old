---
name: tickets
description: Cut a spec, or what was decided in this conversation, into tickets – thin complete slices, one session each, with their blockers – and publish them labelled ready on the user's yes.
disable-model-invocation: true
argument-hint: "[spec issue number]"
---

Cut the work into tickets. `$ARGUMENTS` names the spec's issue: read it with its comments. Without it: the spec written in this conversation, or the conversation itself.

## 1. Slice

- A ticket is a thin path through every layer – data, logic, screen, test – that can be shown working on its own. Never one layer alone.
- It fits one session. In doubt, cut smaller.
- A new project: the first ticket is its skeleton – almost empty, but it runs, its checks run on every pull request, and it is deployed.
- Work that only prepares the ground comes first, as its own ticket.
- A ticket names its blockers: the tickets that must land before it starts. Real ones only.
- One mechanical change across the whole code, such as a rename: add the new beside the old, move the callers in batches, remove the old last.

## 2. Show

- A numbered list. For each: title, what it makes work, blocked by.
- Ask: right size? Right blockers? Change it until the user says yes.
- Publish nothing before that yes.

## 3. Publish

- Blockers first, so that each ticket names real numbers.
- Title: what will be true, in Conventional Commits form – `feat: a visitor asks for a quote`.
- Body:

  ```markdown
  ## What to build

  <what this ticket makes work, for the person who uses it>

  ## Done when

  - [ ] <something one can check>

  ## Out of scope

  - <what belongs to another ticket>
  ```

- Labelled `ready`.
- Sub-issue of the spec, when there is one: `gh api -X POST repos/<owner>/<repo>/issues/<spec>/sub_issues -F sub_issue_id=<ticket's id>`.
- Blockers: `gh api -X POST repos/<owner>/<repo>/issues/<ticket>/dependencies/blocked_by -F issue_id=<blocker's id>`. An `id` is the issue's `id` field, not its number.
- Either one refused: `Part of #<spec>` at the top of the body, a `## Blocked by` section at its end.
- Cut from a raw issue, with no spec between: `From #<n>` in the first ticket's body, then close that issue with a line that names the tickets.
- Do not close or change the spec.

End with the tickets that can start now. Next: `/mehmetcinar-skills:start <number>`.
