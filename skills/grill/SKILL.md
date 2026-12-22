---
name: grill
description: Interview the user about an idea, a plan or a decision until nothing is assumed – short questions in rounds, each with a recommended answer. Use when the user asks to be grilled, or to think something through before it is built.
argument-hint: "[the idea]"
---

Interview the user until nothing is assumed. Build nothing.

## Rounds

- Open with what is wrong with the idea: the weak assumption, the cheaper way, the reason not to do it.
- A round asks every question that can be answered now – those that hang on no answer still open. Then wait.
- A question: numbered, one sentence. Then your recommended answer: one sentence, worded so that "yes" accepts it.
- Facts are yours to find: read the repository, look it up. Decisions are the user's.
- What talking cannot settle – how a screen should feel – is not asked. Say it needs a draft: `mehmetcinar-skills:prototype` builds one, on the user's yes.

## As it goes

The repository's instructions on its glossary and its records win. Without any:

- A term agreed: one line in the glossary (`CONTEXT.md` or `GLOSSARY.md`), with the words it replaces.
- A decision hard to undo, surprising, with a real alternative: a record in `docs/adr/`, in the shape of the existing ones. All three, or none. Wait for the user's yes on it.

## Done

When no question is left:

- Say what was decided and what is left out, in a few lines.
- Say whether it fits one spec. Too big: name the first piece – one that can be used on its own – and keep the rest for later.
- Next: `/mehmetcinar-skills:spec`, in this same conversation.
