---
name: prototype
description: Build something throwaway to answer one question that talking cannot settle – how a screen should look, whether a logic feels right. Use when grill hits such a question, or when the user asks for a draft to look at.
---

Throwaway code that answers one question. Say the question first, in one line.

## Rules

- A branch `proto-<slug>`. Never merged.
- One command to run it, or one file to open. Say which.
- The user cannot open it – a cloud session, a phone: show it. A screenshot of each version, or a published page.
- No test, no polish, no handling of what cannot happen here. Nothing kept between runs, unless the question is about that.
- **A look**: two or three versions side by side, with a way to switch. Not one.
- **A logic**: after each action, show the whole state, so that what changed is seen.

## Done

- Ask the user the question again, in front of the draft. Wait for the answer.
- Write the answer where the decision lives – the spec, the issue, or back in `/mehmetcinar-skills:grill`: one or two lines, with the branch's name.
- Commit the draft on its branch. Push it if the user wants it kept.
- Nothing of it goes to `main`: what was decided is built again, through a ticket.
