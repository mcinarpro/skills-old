---
name: close
description: Land a ticket on the user's yes – pull request squash-merged, issue closed, deploy seen green, branch deleted, local main current, next tickets named.
disable-model-invocation: true
argument-hint: "<issue number>"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/cli/circuit.mjs" *)
---

Running this command is the user's yes for issue `$ARGUMENTS`. It is the only way a session merges. Report each step. Stop at the first that fails.

The repository's **Deviations** section wins: if a ticket lands another way there, land it that way.

1. **Ready.** `circuit` is this plugin's command: `node "${CLAUDE_PLUGIN_ROOT}/cli/circuit.mjs"`. `circuit state <n>` – an issue's number, or its pull request's – names the pull request, its checks and its review. It must say *ready to close*: no check fails, and a review by another session holds at the pull request's last commit. Anything else: say so and ask. Already **Landed**: go to 3.
2. **Land.** `gh pr merge <pr> --squash --delete-branch`. `gh` refuses, as in a cloud session: `gh api -X PUT repos/<owner>/<repo>/pulls/<pr>/merge -f merge_method=squash`, then delete the branch. Never a merge commit. Never a push to `main`.
3. **Issue closed.** `Closes #<n>` does it on merge. Check. Still open: close it with a comment.
4. **Live.** Where `main` deploys: see the merge commit end green. Its runs: `gh api repos/<owner>/<repo>/commits/<sha>/check-runs`. Its statuses: `gh api repos/<owner>/<repo>/commits/<sha>/status` – a host such as Vercel reports there, not in the runs. The repository names a live address: open it and see the change. One fails, or the live address shows something broken: say so first, the ticket is not done, and follow `way-back.md`, beside this file.
5. **Nothing lost.** What the ticket left out on purpose – a check not run, a decision put off – goes in a comment on the closed issue, or on the ticket that will pick it up.
6. **The spec.** The ticket's parent: `gh api repos/<owner>/<repo>/issues/<n>/parent`. All its tickets closed: close it, with one line.
7. **Stacked branches.** On each: `git rebase --onto origin/main <old tip of the merged branch>`, the checks, `git push --force-with-lease`. The one case where a pushed branch is rewritten: a merge would conflict wherever the branch changed the merged one's lines. Never on `main`.
8. **Local `main`.** `git switch main`, `git pull`, `git fetch --prune`, `git branch -D <n>-<slug>` – after a squash, `-d` refuses. The remote branch is still there and its deletion is refused: name it for the user.

End with what can start next: `circuit line`, the tickets under **Ready** that nothing blocks.
