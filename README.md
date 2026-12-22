# mehmetcinar-skills

One way to carry an idea to `main`, whatever the project's technology. A Claude Code plugin.

## From an idea to tickets

1. `grill` – an interview, until nothing is assumed.
2. `spec` – what was decided, as one short issue.
3. `tickets` – the spec cut into thin slices, one session each, labelled `ready`.

Small enough for one session: skip `spec`, and run `tickets` on the conversation.

## What arrives raw

A bug reported, an idea noted on a phone, something a session found beside its ticket: an issue in a sentence, with no label. No label means *to sort*.

`triage` checks each one and proposes a way out. On the user's yes:

- **Ready** – it is written as a ticket, and can start.
- **To think through** – labelled `grill`, so it is not sorted again. Then `grill`, and `spec` or `tickets`.
- **Waiting** – a fact is missing: the question goes on the issue, and to the user as a message to send.
- **No** – closed, with its reason.

What `tickets` published is never sorted: it is agreed already.

## The circuit of a ticket

1. An issue labelled `ready`, blockers closed, is assigned.
2. Branch `<issue>-<slug>`, from an up-to-date `main`.
3. Pull request: `Closes #<issue>`, and what each check showed.
4. Another session reviews it. Never the one that wrote the code. A fix is reviewed again.
5. On the user's yes only: one commit on `main`, branch deleted, issue closed.

## The skills

| Skill | Run by | Does |
| --- | --- | --- |
| `/mehmetcinar-skills:setup` | the user, once per repository | The labels, the circuit in the instructions, the merge settings, `main` kept from a direct push, a merge that asks first |
| `/mehmetcinar-skills:grill [idea]` | the user, or the session when asked | The interview |
| `mehmetcinar-skills:prototype` | the session, when talking cannot settle a question | A throwaway draft that answers it |
| `/mehmetcinar-skills:spec` | the user | The spec's issue |
| `/mehmetcinar-skills:tickets [spec]` | the user | The tickets, on the user's yes |
| `/mehmetcinar-skills:triage [issue, or words]` | the user | What arrived raw, sorted: a ticket, a question, to think through, or closed |
| `/mehmetcinar-skills:start [issue]` | the user | Steps 1 and 2 of the circuit, then builds |
| `mehmetcinar-skills:tdd` | the session, where a project asks for tests first | One behaviour, one failing test, the least code |
| `mehmetcinar-skills:ship` | the session, when checks pass | Step 3. Never merges |
| `/mehmetcinar-skills:review <issue>` | the user, in another session | Step 4. Changes no file |
| `/mehmetcinar-skills:fix <issue>` | the user, in the session that built it | What the review says does not hold |
| `/mehmetcinar-skills:close <issue>` | the user – it is the yes | Step 5, and the way back when it breaks what is live |
| `/mehmetcinar-skills:handoff` | the user | Where the work stands, on its issue, for the next session |
| `mehmetcinar-skills:diagnose` | the session, when something is broken | A command that shows the bug, then its cause |
| `/mehmetcinar-skills:release [version]` | the user | The version, its notes, its tag |
| `/mehmetcinar-skills:retro [issue]` | the user | What to change for the next ticket |
| `/mehmetcinar-skills:check` | the user | Where a repository drifts from the circuit |

## The command

`circuit` says where the tickets of a repository stand. It reads GitHub, and changes nothing.

| Command | Says |
| --- | --- |
| `circuit line` | What is to sort or waits for an answer, then every ticket on its way, station by station: Ready, Building, Review, Yours, Landed. Last, what is to think through |
| `circuit state <n>` | One ticket: its pull request, its checks, its review, and what to run next |

- `--json` gives the same to a program. `--repo <owner>/<name>` names another repository than the folder's.
- A skill runs it by its path in the plugin – `node "${CLAUDE_PLUGIN_ROOT}/cli/circuit.mjs"` – so a session has nothing to install. Each skill that calls it allows that one command, and no other.
- In a terminal, or for another program: `npm install -g git+https://github.com/mcinarpro/skills.git`, or from a clone, `bun add -g <its folder>`. Then `circuit line`.
- It needs Node, and `gh` signed in. It asks GitHub through `gh api` alone, so it works in a cloud session too.

## In a project

A plugin loads nothing until a skill runs. So each project states the circuit in a few lines of its `AGENTS.md`: `setup` writes them.

What a project does differently goes under **Deviations**, each with its reason. Deviations win over the skills.

`setup` also keeps `main` from a session's direct push: three deny rules, and a hook of this plugin that works out which branch a push updates. The hook needs Node and acts only where the rules stand. It stops a session, not a terminal: only a rule on GitHub stops both.

And it makes a session ask before a merge: two ask rules, one for `gh pr merge` and one for the same call through `gh api`.

## Install

```bash
claude plugin marketplace add mcinarpro/skills
claude plugin install mehmetcinar-skills@mehmetcinar
```

- No version is set: an update follows the commits of `main`. It is not automatic: `claude plugin update mehmetcinar-skills@mehmetcinar`, then `/reload-plugins`.
- A cloud session does not see a plugin installed on a computer: add it to the account, at `claude.ai/customize/plugins`.

## Evals

`evals/` holds one case per behaviour that must not be lost. Each runs with the plugin and without it.

```bash
claude plugin eval . --runs 2 --scaffold --allow-tools Write Edit Bash --judge-model sonnet
```

- `--scaffold` builds the small repository a case works in. `--allow-tools` lets the session write and run code there.
- `--judge-model sonnet`: the default judge refuses good replies too often.
- The sandbox's shell cannot write. A git step is graded on the attempt, not on the result.
- A check on a format of ours – the handoff's five headings – shows that the skill was applied, not that it does better. Read the gap with that in mind.
- The hook and the command have their own tests: `npm test`. They run on every push to `main` and on every pull request.
- What a skill does on GitHub has no case here. It is tried on a real, throwaway repository, each skill in its own session: `setup`, `spec`, `tickets`, `triage`, `start`, `review`, `fix`, `review` again, `close`, `check`.

## What belongs here

A skill enters when two projects need it. What one project alone needs stays in that project.

## Credits

The interview in rounds, the short spec, the thin slices, the test-first loop, the throwaway draft, the handoff, the bug hunt and the look back come from [Matt Pocock's skills](https://github.com/mattpocock/skills).
