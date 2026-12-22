---
name: start
description: Pick up one ticket – an issue labelled ready, blockers closed – create its branch, report, then build it.
disable-model-invocation: true
argument-hint: "[issue number]"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/cli/circuit.mjs" *)
---

Running this command is the user's word for the whole ticket: commits, branch pushed, pull request. Nothing reaches `main` without their yes.

The repository's **Deviations** section (`AGENTS.md`, `CLAUDE.md`) wins over this skill. Say which one applied.

## 1. Choose

- `circuit` is this plugin's command: `node "${CLAUDE_PLUGIN_ROOT}/cli/circuit.mjs"`.
- `$ARGUMENTS` names the issue. Without it: `circuit line`, and ask among the tickets under **Ready** that nothing blocks.
- `circuit state <n>` says where the ticket stands.
- To sort, or waiting for an answer: not a ticket yet. Stop: `/mehmetcinar-skills:triage <n>` makes it one. To think through: `/mehmetcinar-skills:grill #<n>` comes first.
- Blocked: refuse it, unless told to stack on the blocker's branch.
- At **Building** or further – assigned, a branch `<n>-*`, a pull request: someone's work in progress. Stop and ask. Told to take it over: keep its branch, read its **Handoff** comment first.

## 2. Read

- The issue and its comments. Its parent, if it names one.
- The repository's instructions, its glossary (`CONTEXT.md` or `GLOSSARY.md`), the records in `docs/adr/` for the area.

## 3. Set up

- `git switch main`, `git pull`, `git fetch --prune`. Dirty working tree: stop and say so.
- `git switch -c <n>-<slug>` – a few lowercase words from the title: `66-task-details-screen`.
- Stacked ticket: branch from the blocker's branch.
- A session given its branch (a cloud session) keeps it.
- Assign the issue: `gh issue edit <n> --add-assignee @me`. `gh` refuses, as in a cloud session: `gh api -X POST repos/<owner>/<repo>/issues/<n>/assignees -f "assignees[]=<login>"`, the login from `gh api user --jq .login`.

## 4. Report, then build

- Report in a few lines: ticket, branch, what will be true when done, where the tests go, open questions.
- Ask what the issue does not answer. Do not guess.
- Build as the repository's instructions say. Tests first where they ask for it: call the Skill tool with `mehmetcinar-skills:tdd`.
- Anything outside the ticket becomes an issue with no label, not code: `/mehmetcinar-skills:triage` sorts it later.
- Checks pass: call the Skill tool with `mehmetcinar-skills:ship`.
