---
name: review
description: Review a ticket's pull request against its issue – read the diff, run the checks, write what does not hold in one comment. Changes no file. For another session than the one that wrote the code.
disable-model-invocation: true
argument-hint: "<issue or pull request number>"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/cli/circuit.mjs" *)
---

Review the pull request of `$ARGUMENTS`. Change no file. Push nothing. Do not merge.

You wrote this code earlier in this conversation: stop and say so. A review is another session's.
The same computer, clone or account does not make it the same session.

## 1. Read

- The pull request – `node "${CLAUDE_PLUGIN_ROOT}/cli/circuit.mjs" state <n>` names it: its body, its diff, its comments.
- A review is there already: read what changed since the commit it names, and whether what did not hold now does.
- The issue it closes, and the spec it is part of: what was asked, **Done when**, **Out of scope**.
- The repository's instructions, its glossary, the records in `docs/adr/` for the area.

## 2. Run

- Check out the branch. Run every check the repository and the ticket name.
- Do not take the pull request's word for a check: see it pass.

## 3. Judge

Five questions, kept apart:

- **The ticket.** Asked and missing, or half done. Done and not asked. Done and wrong.
- **The repository.** A rule of its instructions broken: name the rule. A record of `docs/adr/` contradicted. A word the glossary does not know.
- **The code.** A bug. A case not handled. A test that would still pass with the code broken.
- **Its shape.** The same lines twice. A name that says something else. A layer nothing needs. One change spread over many files. Under **Could be better**.
- **What it exposes.** A secret in the diff. Input trusted unchecked. Data sent to a third party. On a screen: a phone's width, the keyboard alone.

Leave out what a tool already checks: format, lint, types.

## 4. Write

One comment on the pull request:

```markdown
## Review

**Verdict:** holds | does not hold – at `<commit reviewed>`

### Does not hold

- `path:line` – <what, and why>

### Could be better

- <what, and why>

### Checks

- `<command>` – <what it showed>
```

- Nothing found: say so in that comment. Do not invent a finding.
- Report the verdict. Next: `/mehmetcinar-skills:fix <n>` in the session that built it – or the user's `/mehmetcinar-skills:close <n>`.
