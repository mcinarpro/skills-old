---
name: setup
description: Set a repository up for the circuit, once – the labels, the circuit and its Deviations in the instructions, GitHub's merge settings, main kept from a direct push, a merge that asks first. Safe to run again.
disable-model-invocation: true
---

Set this repository up for the circuit. Look first, show what will change, write on the user's yes. Leave alone what is already right.

## 1. Look

- The repository on GitHub: `git remote -v`. None: stop and say so.
- Instructions: `AGENTS.md`, `CLAUDE.md`. A `## Working a ticket` or `## Deviations` section already?
- Labels: `gh api repos/<owner>/<repo>/labels --jq '.[].name'`.
- Merge settings: `gh api repos/<owner>/<repo> --jq '{allow_squash_merge, allow_merge_commit, allow_rebase_merge, delete_branch_on_merge}'`.
- `.claude/settings.json`: its `permissions.deny` and `permissions.ask` rules.
- Checks: the commands that must pass before a pull request – in the instructions, the package scripts, the CI workflows.

## 2. Show, then ask

- One list: what is right already, what will be written, what is left to the user.
- One question: go?

## 3. Write

**The labels.** `ready`: an issue a session may start. `spec`: what was decided, to cut into tickets. `waiting`: a question was asked on it. `grill`: a decision is missing. None of the four: an issue to sort.

- `gh api -X POST repos/<owner>/<repo>/labels -f name=ready -f color=0e8a16 -f description="Specified and agreed: a session may start it"`
- `gh api -X POST repos/<owner>/<repo>/labels -f name=spec -f color=5319e7 -f description="What was decided: to cut into tickets"`
- `gh api -X POST repos/<owner>/<repo>/labels -f name=waiting -f color=fbca04 -f description="A question was asked: waits for its answer"`
- `gh api -X POST repos/<owner>/<repo>/labels -f name=grill -f color=1d76db -f description="A decision is missing: to think through"`
- Same meaning under another name (`ready-for-agent`, `needs-info`): do not add a second. Ask whether to rename it.

**The instructions.** `AGENTS.md` if it exists, else `CLAUDE.md`. Neither: create `AGENTS.md`.

- The block is in `AGENTS.md` and a `CLAUDE.md` exists: it must hold a line `@AGENTS.md`. Missing: add it. No `CLAUDE.md`: `AGENTS.md` is read by itself.
- Add the block of `circuit.md`, beside this file. Already there: update it in place.
- Never touch what the project wrote under **Deviations**.
- **Checks**: the commands found in step 1. Already named elsewhere in the file: leave that heading out.

**The merge settings.** Squash only, branch deleted on merge.

- `gh api -X PATCH repos/<owner>/<repo> -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false -F delete_branch_on_merge=true`
- Refused, as in a cloud session: leave them to the user – Settings → General → Pull Requests.

**`main` kept from a direct push.** Add to `permissions.deny` in `.claude/settings.json`, keeping what is there:

```json
[
  "Bash(git push origin main)",
  "Bash(git push origin main *)",
  "Bash(git push * origin main)"
]
```

- These catch the plain forms. Where they stand, the plugin's hook catches the rest – a bare `git push` on `main`, `HEAD:main`, `git -C` – and a plain `--force`. It needs Node.
- A repository whose **Deviations** say it commits on `main`: leave them out. The hook then stays quiet there.
- Both stop a session, not a terminal. A rule on GitHub stops both: Settings → Rules, a pull request required on `main`. Free on a public repository, a paid plan on a private one. Left to the user.

**A merge that asks first.** Add to `permissions.ask` in `.claude/settings.json`, keeping what is there:

```json
[
  "Bash(gh pr merge *)",
  "Bash(gh api *pulls/*/merge*)"
]
```

- A session then asks before it merges, `close` included: one more yes, on the step that is hard to undo.

## 4. Report

- What was written, what was right already, what is left to the user.
- Do not commit. Show the diff: the user says how it lands.
