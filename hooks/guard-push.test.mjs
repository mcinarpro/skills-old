// Run: node --test hooks/guard-push.test.mjs
// Each case hands the hook one command, in a real clone, and reads its verdict.

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hook = join(dirname(fileURLToPath(import.meta.url)), "guard-push.mjs");
const DENY = { permissions: { deny: ["Bash(git push origin main)"] } };

let root;
let guardedRepo;
let freeRepo;

const git = (dir, ...args) => execFileSync("git", ["-C", dir, ...args], { stdio: "pipe" });

// A clone of a remote whose default branch is main, on the branch asked for.
function clone(name, settings) {
  const remote = join(root, `${name}.git`);
  const dir = join(root, name);
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", remote]);
  execFileSync("git", ["init", "-q", "-b", "main", dir]);
  git(dir, "config", "user.email", "test@example.com");
  git(dir, "config", "user.name", "test");
  git(dir, "remote", "add", "origin", remote);
  if (settings) {
    mkdirSync(join(dir, ".claude"));
    writeFileSync(join(dir, ".claude", "settings.json"), JSON.stringify(settings));
  }
  writeFileSync(join(dir, "README.md"), "# test\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "chore: a repository");
  git(dir, "push", "-q", "-u", "origin", "main");
  git(dir, "remote", "set-head", "origin", "main");
  git(dir, "branch", "2-a-ticket");
  return dir;
}

function refused(dir, branch, command) {
  git(dir, "switch", "-q", branch);
  const run = spawnSync("node", [hook], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: dir }),
    encoding: "utf8",
  });
  assert.ok(run.status === 0 || run.status === 2, `exit ${run.status}: ${run.stderr}`);
  return run.status === 2;
}

before(() => {
  root = mkdtempSync(join(tmpdir(), "guard-push-"));
  guardedRepo = clone("guarded", DENY);
  freeRepo = clone("free", null);
});
after(() => rmSync(root, { recursive: true, force: true }));

const REFUSED = [
  ["main", "git push"],
  ["main", "git push origin HEAD"],
  ["main", "git push origin main"],
  ["main", "git push -u origin main"],
  ["2-a-ticket", "git push origin HEAD:main"],
  ["2-a-ticket", "git push origin 2-a-ticket:refs/heads/main"],
  ["2-a-ticket", "git -C . push origin main"],
  ["2-a-ticket", "git -c push.default=current push origin main"],
  ["2-a-ticket", "git commit -m x && git push origin main"],
  ["2-a-ticket", "git push --all"],
  ["2-a-ticket", "git push origin :main"],
  ["2-a-ticket", 'bash -c "git push origin main"'],
  ["2-a-ticket", 'git push origin "$branch"'],
  ["2-a-ticket", "git push --force-with-lease origin main"],
  ["2-a-ticket", "git push origin 2-a-ticket --force"],
  ["2-a-ticket", "git push -f origin 2-a-ticket"],
  ["2-a-ticket", "git push origin +2-a-ticket"],
  // The line switches to main before it pushes: the hook runs before the switch does.
  ["2-a-ticket", "git switch main && git merge 2-a-ticket && git push"],
  ["2-a-ticket", "git checkout main && git push"],
  ["2-a-ticket", "git checkout main; git push origin HEAD"],
  ["2-a-ticket", "git switch main\ngit push"],
  ["2-a-ticket", 'bash -c "git switch main && git push"'],
  ["2-a-ticket", "git switch - && git push"],
  // A word of the shell before the command.
  ["2-a-ticket", "if true; then git push origin main; fi"],
  ["2-a-ticket", "for b in main; do git push origin $b; done"],
  ["2-a-ticket", "{ git push origin main; }"],
  ["2-a-ticket", "! git push origin main"],
  ["2-a-ticket", "eval git push origin main"],
  // A redirection is not a branch.
  ["2-a-ticket", "git push origin main>/dev/null"],
  ["2-a-ticket", "git push origin main > /dev/null 2>&1"],
  ["main", "git push > /dev/null 2>&1"],
  ["main", "git push 2>&1 | tail -3"],
];

const ALLOWED = [
  ["main", "git status"],
  ["main", "git pull"],
  ["2-a-ticket", "git push"],
  ["2-a-ticket", "git push -u origin 2-a-ticket"],
  ["2-a-ticket", "git push origin HEAD"],
  ["2-a-ticket", "git push --force-with-lease origin 2-a-ticket"],
  ["2-a-ticket", "git push origin --delete 2-a-ticket"],
  ["2-a-ticket", "git push origin v1.0.0"],
  ["2-a-ticket", "git push --tags"],
  ["2-a-ticket", 'git commit -m "docs: say that git push origin main is refused"'],
  ["2-a-ticket", "cat > NOTES.md <<'EOF'\ngit push origin main\nEOF"],
  ["2-a-ticket", "echo done; ls"],
  ["main", "git switch 2-a-ticket && git push"],
  ["main", "git switch -c 3-another && git push -u origin 3-another"],
  ["main", "git checkout -b 3-another && git push"],
  ["2-a-ticket", "git checkout main -- README.md && git commit -m x && git push"],
  ["2-a-ticket", "git checkout README.md && git push"],
  ["2-a-ticket", "git switch - && git push origin 2-a-ticket"],
  ["2-a-ticket", "if true; then git push; fi"],
  ["2-a-ticket", "git push -u origin 2-a-ticket 2>&1 | tail -3"],
  ["2-a-ticket", "git push > /dev/null 2>&1"],
];

for (const [branch, command] of REFUSED) {
  test(`on ${branch}, refused: ${command}`, () => assert.equal(refused(guardedRepo, branch, command), true));
}

for (const [branch, command] of ALLOWED) {
  test(`on ${branch}, allowed: ${command.split("\n")[0]}`, () => assert.equal(refused(guardedRepo, branch, command), false));
}

test("a branch that tracks main is refused a bare push", () => {
  git(guardedRepo, "branch", "-f", "tracks-main", "origin/main");
  git(guardedRepo, "branch", "--set-upstream-to=origin/main", "tracks-main");
  assert.equal(refused(guardedRepo, "tracks-main", "git push"), true);
});

test("a push from another folder is judged where it runs", () => {
  assert.equal(refused(freeRepo, "2-a-ticket", `git -C ${guardedRepo} push origin main`), true);
  assert.equal(refused(freeRepo, "2-a-ticket", `cd ${guardedRepo} && git push origin main`), true);
});

test("a repository that did not ask is left alone", () => {
  assert.equal(refused(freeRepo, "main", "git push origin main"), false);
  assert.equal(refused(freeRepo, "main", "git push --force"), false);
});

test("input it cannot read lets the call through", () => {
  const run = spawnSync("node", [hook], { input: "not json", encoding: "utf8" });
  assert.equal(run.status, 0);
});
