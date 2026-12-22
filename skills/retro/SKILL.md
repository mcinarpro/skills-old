---
name: retro
description: Look back at a ticket or a session and name what to change so that the next one goes better – a check, a rule, a skill. Proposes, changes nothing.
disable-model-invocation: true
argument-hint: "[issue number]"
---

Look back at `$ARGUMENTS`: its issue, its pull request, its review, this conversation. Without it: this session. Propose. Change nothing.

## What to look for

- **Time lost.** Where the session searched long, went back, or asked what was written somewhere.
- **Caught late.** What the review or the user caught that a check could have.
- **Said twice.** What the user had to say again.
- **Dead weight.** A line of the instructions or of a skill that changed nothing. A step nobody needed.

## Where a fix goes – the first that fits

1. **A check**: a test, a lint rule, a CI step. For anything mechanical. Never a written rule where a check can do it.
2. **The review**: a rule for the reviewer, when it takes judgement.
3. **The instructions**: one line in `AGENTS.md`, when every session needs it. Or one line removed.
4. **A skill of this plugin**: when it would hold in every project. As an issue on the plugin's repository.

## Report

- Three findings at most, the costliest first. Each: what happened, where the fix goes, the line or the check to add.
- Nothing worth changing: say so.
- The user picks. What is picked becomes a ticket: `/mehmetcinar-skills:tickets`.
