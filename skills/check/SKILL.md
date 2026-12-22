---
name: check
description: Say where a repository drifts from the circuit – its setup and its last merges – apart from what its Deviations allow. Reads only.
disable-model-invocation: true
---

Compare this repository with the circuit. Change nothing.

## 1. What is set up

- Labels `ready`, `spec`, `waiting` and `grill`: `gh api repos/<owner>/<repo>/labels --jq '.[].name'`.
- Squash only, branch deleted on merge: `gh api repos/<owner>/<repo> --jq '{allow_squash_merge, allow_merge_commit, allow_rebase_merge, delete_branch_on_merge}'`.
- The instructions: `## Working a ticket` says what `../setup/circuit.md` says, from this skill's folder. `## Deviations` is there. The checks are named.
- `.claude/settings.json` denies a push to `main`, and asks before a merge.

## 2. What was done

- The last 20 commits on `main`: `gh api "repos/<owner>/<repo>/commits?per_page=20"`. Each comes from a pull request – `gh api repos/<owner>/<repo>/commits/<sha>/pulls` is not empty; a `(#<n>)` proves nothing, it may name the issue –, follows Conventional Commits, carries no attribution line.
- The last 20 merged pull requests: `gh api "repos/<owner>/<repo>/pulls?state=closed&per_page=20"`, those with `merged_at`. Each closes an issue – `Closes #<n>` in its body – from a branch `<issue>-<slug>`. A revert – `Reverts #<n>`, from a branch `revert-…` – closes none and has no review: leave it out.
- The last 5 of them: a `## Review` comment before the merge.
- Branches: `gh api "repos/<owner>/<repo>/branches?per_page=100"`. None left from a merged pull request.

Older than the commit that added `## Working a ticket`: leave it out.

## 3. Sort

Read **Deviations** first. Then one list, in three parts:

- **Follows.** One line.
- **Deviates, written.** What differs and stands under **Deviations**. Fine.
- **Drifts.** What differs and is written nowhere. For each: the evidence – a commit, a pull request – and the two ways out: follow the circuit, or write the deviation with its reason.
