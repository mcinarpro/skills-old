---
name: release
description: Cut a release from main on the user's yes – the next version from the commits, its notes, its tag. The build and the upload stay the repository's.
disable-model-invocation: true
argument-hint: "[version]"
---

A release is a tag on `main`. Report each step. Stop at the first that fails.

The repository's instructions win: the form of its tag, its notes, what builds and what publishes.

1. **`main` is clean and current.** `git switch main`, `git pull --ff-only`, nothing uncommitted. Its checks are green.
2. **Something to release.** The last tag: `git describe --tags --abbrev=0`. The commits since: `git log <tag>..HEAD --oneline`. None: say so and stop.
3. **The version.** A `feat` since the last tag: the minor. Only `fix`: the patch. Something users rely on breaks: the major. `0.x` until the user says it is `1.0.0`. `$ARGUMENTS` is the user's choice. Wait for the user's yes.
4. **The notes.** What someone using it will notice, in the glossary's words. Not the list of commits. A `CHANGELOG.md` exists: the version goes at its top.
5. **Where the version is written.** A manifest carries it – `package.json`, `plugin.json`: set it, in a commit `chore: release <version>` that lands as the repository's instructions say.
6. **The tag.** `git tag -a v<version> -m "<version>"`, then `git push origin v<version>`. Once pushed, a tag is taken for good.
7. **Out.** What the tag starts – a workflow, a build: see it end green. What is left to the user – an upload, a button: say exactly what, and where.
