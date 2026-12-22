## Working a ticket

- Start from an issue labelled `ready`, blockers closed. Assign it first.
- Branch `<issue>-<slug>` from an up-to-date `main`. Never commit on `main`.
- Conventional Commits, with the issue: `feat: the Projects panel lists the projects (#12)`. No attribution lines.
- Checks pass: push the branch and open a pull request – `Closes #<issue>`, and what each check showed. Do not merge.
- Another session reviews it. Never the one that wrote the code.
- On the user's yes only: one commit on `main`, branch deleted, issue closed.
- Found outside the ticket, or reported: an issue with no label, in a sentence or two. It is sorted before it is built.

The `mehmetcinar-skills` plugin does these steps: `triage`, `start`, `ship`, `review`, `fix`, `close`.

## Checks

None yet.

## Deviations

What this repository does differently from *Working a ticket*, each with its reason.

- None.
