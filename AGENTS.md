# mehmetcinar-skills

A Claude Code plugin: skills, a hook, the `circuit` command. What is pushed to `main` reaches every project at its next update of the plugin. There is no version in between.

## Working here

- On `main`, directly. No branch, no pull request.
- One commit per change, in Conventional Commits, in English. No attribution lines.
- A skill enters when two projects need it. Before a new one: a line in one that exists.

## Before a push

- `npm test`.
- A skill changed that has a case in `evals/`: `claude plugin eval . --case "<its name>*" --scaffold --allow-tools Write Edit Bash --judge-model sonnet`. Read what failed: a grader may be wrong, a skill too.
- A skill that talks to GitHub: tried on a throwaway repository when what it writes there changes. Not done: say so.

## What moves together

- A form a skill writes and `circuit` reads – a label, a branch's name, `Closes #<n>`, `## Review`, `## Answer to the review`, `## Question` – changes in both, in the same commit, with a test.
- `circuit --json` is read by other programs: a field is added, never renamed or taken away.
- A label, or a line of `skills/setup/circuit.md`: `setup` writes it, `check` looks for it.
- A skill added or renamed: the table of the `README.md`, and the skills that name it.

## How a skill is written

- Short lines. One idea each. What to do, then why when it is not obvious.
- A line that would change nothing for the session goes.
- Nothing about one project, one person or one machine.
- `gh` has a second way through `gh api`, for a cloud session.

## Deviations

- The circuit of tickets is not followed here: one person, small changes, and the checks above.
