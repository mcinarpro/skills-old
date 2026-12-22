# The way back

For a change that landed and breaks what is live. First what people use works again. Then the cause.

1. **Say it.** What is broken, since which commit, who meets it. Propose one way back below. Wait for the user's yes.
2. **What a way back does not undo.** A migration, data rewritten, a message sent: the pull request says it first in its body, with its own way back. Follow that one. None is written: stop, and ask before going back – the old code may not read the new data.
3. **Go back.** The first that fits:
   - **The host's version before.** The host keeps its last deployments: put the one before back in service. The quickest. It is the user's when it takes a button: say which, and where. `main` still holds the change: do the revert too, or the next deploy brings it back.
   - **A revert.** From an up-to-date `main`: `git switch -c revert-<pr>-<branch>`, `git revert --no-edit <sha>`, the checks, then a pull request that says `Reverts #<pr>` and what broke. Not `Closes`: nothing is done. Several changes landed since and it conflicts: stop and say so.
   - The user's yes covers its merge once its checks are green. No review: it brings back code that was read already.
4. **See it work.** The deploy green, the live address opened, the thing that broke tried again.
5. **The ticket is open again.** `gh api -X PATCH repos/<owner>/<repo>/issues/<n> -f state=open`, a comment with what broke and what showed it, its assignee taken off: `gh api -X DELETE repos/<owner>/<repo>/issues/<n>/assignees -f "assignees[]=<login>"`. It stands at **Ready** again.

Next: `/mehmetcinar-skills:start <n>`, which finds the cause first with `mehmetcinar-skills:diagnose`. What would have caught it before `main` is a check to add: it belongs to that ticket.
