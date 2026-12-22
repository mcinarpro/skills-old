---
name: diagnose
description: Find the cause of a bug or a slowdown – first a command that goes red on this very bug, then one guess at a time. Use when something is broken, failing or slow and the cause is not known.
---

No theory before a command that shows the bug.

It came with a change just landed, and people meet it now: the way back first – `../close/way-back.md`, from this skill's folder. Then the cause.

## 1. A command that goes red

- One command, run unattended, that fails on this bug and will pass once it is fixed: a test, a script against the running app, a replayed request, a browser script.
- It shows the symptom the user described. Not a neighbour.
- Seconds, not minutes. The same verdict every run.
- A bug that comes and goes: make it come more often – loop it, add load – until it can be worked on.
- No such command after real tries: stop. Say what was tried, and what would help – access, a captured log, a recording.

## 2. Narrow

- Make the case smaller while it stays red: less data, fewer steps.
- It worked before: `git bisect run <command>`.

## 3. One guess at a time

- Three guesses at most, the likeliest first, each with what would prove it wrong.
- Test one. Change one thing. Put back what proved nothing.
- A line added to look is removed before the fix.

## 4. Fix

- A fix lands as any change does. On a ticket: its branch. No ticket, where the repository works by tickets: stop here – write the issue, with the command and the cause, no label, and name `/mehmetcinar-skills:triage <n>`.
- The command becomes a test, kept where the repository's tests live.
- Fix the cause, not the symptom. The least code.
- See it green. Run the other checks.

## 5. Say

- The cause in one sentence, the fix, and what to add that would have caught it sooner: a check, a rule. Why the tests missed it is not that.
- No secret in what is shown: mask it.
