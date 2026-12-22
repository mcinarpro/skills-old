---
name: tdd
description: Build test-first – one behaviour, one failing test, the least code that passes it. Use when the repository's instructions or the user ask for tests first, or to fix a bug by a test that shows it.
---

One behaviour at a time: a test, seen red, then the least code that turns it green.

## Before the first test

- Say where the tests go: the public entry where the behaviour is seen from outside – an endpoint, a state holder, a screen. As few places as possible.
- The spec names them under **Checks**. Otherwise propose them, each with what it catches and what it misses, and wait for the user's yes.

## A step

1. Write one test, named as a sentence of the domain: *a slot already taken cannot be booked*.
2. Run it and see it red. Green at once proves nothing: break the code on purpose, see it red, restore the code.
3. Write the least code that turns it green. Nothing for a test not yet written.
4. Run the tests around it. Then the next step.

## A test worth keeping

- It goes through the public entry. It does not reach inside: no private method, no mock of the code's own parts, no look at the database behind the entry.
- Its expected value comes from elsewhere than the code: a known literal, a worked example, the spec. Never the same calculation again.
- A stand-in for something outside – a service, a clock – answers what the real one would.
- It still passes after the inside is rewritten.

## Not in the loop

- All the tests first, then all the code.
- Tidying up: that is for the review.
- A hole the step leaves open stays open. Name it in the report.
