---
name: fix
description: Fix what a review says does not hold, push again, answer the review. For the session that built the ticket.
disable-model-invocation: true
argument-hint: "<issue or pull request number>"
---

The review of `$ARGUMENTS` is a comment on its pull request. Fix what it says does not hold. Do not merge.

- Read the review. Take each line under **Does not hold**.
- You disagree with one: do not fix it. Say why in the answer.
- **Could be better**: only what costs a few lines. The rest becomes an issue with no label, or nothing.
- Nothing beyond the review: no new idea, no tidying.
- `main` moved and the branch conflicts: `git merge origin/main`, resolve. Never a rebase.
- Run every check again. Commit, push the branch. Never a force-push.
- Answer in one comment on the pull request, under the heading `## Answer to the review`: each line of the review, fixed – in which commit – or not, and why.

Next: `/mehmetcinar-skills:review <n>` again, in the other session – a fix is code nobody has read. Then the user's `/mehmetcinar-skills:close <n>`.
