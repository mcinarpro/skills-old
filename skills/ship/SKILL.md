---
name: ship
description: Push a ticket's branch and open its pull request, with what each check showed. Use when the checks of a ticket started with start pass, or when the user says to ship. Never merges.
argument-hint: "[issue number]"
---

The repository's **Deviations** section wins: no pull request, or commits and pushes left to the user – do that and stop.

## 1. Check

- The ticket: the one the branch names (`<n>-<slug>`), or `$ARGUMENTS`.
- Run every check the repository and the ticket name. A failing one stops here: say which, and what it printed.
- A check that could not run is named in the pull request.
- Read the diff against `main` as a reviewer would: nothing outside the ticket, no stray file.

## 2. Commit and push

- Conventional Commits, with the issue: `feat: the Projects panel lists the projects (#12)`.
- No attribution lines, in commits or in the pull request. A footer the session's own platform adds to a post stays.
- `main` moved and the branch conflicts: `git merge origin/main`, resolve, run the checks again. Never a rebase of a pushed branch.
- `git push -u origin <branch>`. Never `main`. Never a force-push.

## 3. Open the pull request

- Towards `main`, titled as the ticket. One per ticket: update the existing one.
- Body: the repository's template if it has one. Otherwise:

  ```markdown
  Closes #<n>

  ## What changes

  <what someone using the product will notice>

  ## Checks

  - `<command>` – <what it showed>

  ## Left out

  <left out on purpose, or a check that could not run – or "Nothing.">
  ```

- Hard to undo – a migration, data rewritten, a message sent: say it first in the body, with the way back.

## 4. Stop

- Do not merge. Do not review your own work: another session does, in a comment on the pull request.
- Report: where the pull request is, what each check showed, and what it waits for – `/mehmetcinar-skills:review <n>` in another session, then the user's `/mehmetcinar-skills:close <n>`. `<n>` is the issue's number, not the pull request's.
