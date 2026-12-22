#!/usr/bin/env node
// Refuses a `git push` that would update the default branch, and a plain force-push.
//
// Claude Code runs this before every Bash call (hooks.json). Exit 2 refuses the call; stderr says why.
// It acts only in a repository that asks for it: one whose .claude/settings.json denies SWITCH,
// the rule `setup` writes. Everywhere else it stays quiet.
//
// Why a script and not more deny rules: a rule matches the text of a command, and the same push
// has many texts – a bare `git push` on main, `HEAD:main`, `git -C . push origin main`.
// This works out which branch the push updates – also when the same command line switches to
// another branch first: the hook runs before any of it does.
//
// It guards against a mistake, it is not a lock: a doubt about its own working – no git, a command
// it cannot read – lets the call through. Only a rule on GitHub holds against everything.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const SWITCH = "Bash(git push origin main)";
const SHELLS = ["bash", "sh", "zsh"];
const WRAPPERS = ["sudo", "command", "env", "time", "nohup", "exec"];
// Words of the shell that stand before a command: `then git push`, `{ git push; }`.
const KEYWORDS = ["if", "then", "elif", "else", "while", "until", "do", "{", "!"];
// Options of `git switch` and `git checkout` that name the branch they create.
const CREATES = ["-c", "-C", "-b", "-B", "--orphan"];
// Options of `git push` that take the next word as their value.
const TAKES_VALUE = ["-o", "--push-option", "--repo", "--receive-pack", "--exec"];

function git(dir, ...args) {
  try {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

// A here-document's body is text, not commands: a README that names `git push origin main` must pass.
function withoutHeredocs(command) {
  const kept = [];
  let until = null;
  for (const line of command.split("\n")) {
    if (until !== null) {
      if (line.trim() === until) until = null;
      continue;
    }
    kept.push(line);
    const opens = line.match(/<<-?\s*['"]?([A-Za-z_]\w*)['"]?/);
    if (opens) until = opens[1];
  }
  return kept.join("\n");
}

// Splits a command line into simple commands, each a list of words, quotes removed.
function simpleCommands(command) {
  const all = [];
  let words = [];
  let word = "";
  let started = false;
  let quote = null;
  const endWord = () => {
    if (started) words.push(word);
    word = "";
    started = false;
  };
  const endCommand = () => {
    endWord();
    if (words.length) all.push(words);
    words = [];
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === "\\" && quote === '"' && i + 1 < command.length) word += command[++i];
      else word += c;
    } else if (c === "'" || c === '"') {
      quote = c;
      started = true;
    } else if (c === "\\" && i + 1 < command.length) {
      word += command[++i];
      started = true;
    } else if (c === ">" || c === "<") {
      // A redirection is not an argument: `2>&1`, `> /dev/null`, `main>out`. Its number, its
      // operator and its target are dropped.
      if (/^\d*$/.test(word)) {
        word = "";
        started = false;
      } else endWord();
      while (i + 1 < command.length && "<>&|".includes(command[i + 1])) i++;
      while (i + 1 < command.length && " \t".includes(command[i + 1])) i++;
      let inside = null;
      while (i + 1 < command.length) {
        const next = command[i + 1];
        if (inside) {
          if (next === inside) inside = null;
        } else if (next === "'" || next === '"') inside = next;
        else if (" \t\n;|&()<>".includes(next)) break;
        i++;
      }
    } else if ("\n;|&()".includes(c)) {
      endCommand();
    } else if (c === " " || c === "\t") {
      endWord();
    } else {
      word += c;
      started = true;
    }
  }
  endCommand();
  return all;
}

// The branch a `git switch` or a `git checkout` leaves the repository on: its name, "" for no
// branch, null when it cannot be told, undefined when the branch stays.
function landsOn(dir, verb, args) {
  // `git checkout main -- file` restores a file: the branch stays.
  if (verb === "checkout" && args.includes("--")) return undefined;
  const named = [];
  for (let i = 0; i < args.length; i++) {
    if (CREATES.includes(args[i])) return args[i + 1] ?? null;
    if (args[i] === "--detach" || args[i] === "-d") return "";
    if (args[i] === "-" || !args[i].startsWith("-")) named.push(args[i]);
  }
  // No name, or `git checkout <commit> <file>`: the branch stays.
  if (named.length !== 1) return undefined;
  const [to] = named;
  if (to === "-" || /[$`]|@\{/.test(to)) return null;
  if (git(dir, "rev-parse", "--verify", "--quiet", `refs/heads/${to}`)) return to;
  // A branch only the remote has: git creates it here under the same name.
  if (git(dir, "for-each-ref", "--count=1", `refs/remotes/*/${to}`)) return to;
  if (git(dir, "rev-parse", "--verify", "--quiet", `${to}^{commit}`)) return "";
  // A file, or nothing git knows: the branch stays.
  return undefined;
}

// Every `git push` of a command line, each with the directory it runs in, its arguments and the
// branch an earlier `git switch` of the same line left its repository on.
function pushes(command, cwd, moved = new Map()) {
  const found = [];
  let dir = cwd;
  const repository = (at) => git(at, "rev-parse", "--show-toplevel") || at;
  for (const words of simpleCommands(withoutHeredocs(command))) {
    let i = 0;
    while (i < words.length && (/^[A-Za-z_]\w*=/.test(words[i]) || WRAPPERS.includes(words[i]) || KEYWORDS.includes(words[i]))) i++;
    const name = words[i];
    if (name === "cd" && words[i + 1]) {
      dir = resolve(dir, words[i + 1]);
    } else if (SHELLS.includes(name)) {
      // bash -c "git push origin main": the quoted text is a command line of its own.
      for (const inner of words.slice(i + 1)) if (/\s/.test(inner)) found.push(...pushes(inner, dir, moved));
    } else if (name === "eval") {
      found.push(...pushes(words.slice(i + 1).join(" "), dir, moved));
    } else if (/(^|[\\/])git(\.exe)?$/.test(name ?? "")) {
      let at = dir;
      i++;
      while (i < words.length && words[i].startsWith("-")) {
        if (words[i] === "-C") at = resolve(at, words[i + 1] ?? ".");
        i += ["-C", "-c", "--git-dir", "--work-tree", "--namespace"].includes(words[i]) ? 2 : 1;
      }
      if (words[i] === "switch" || words[i] === "checkout") {
        const to = landsOn(at, words[i], words.slice(i + 1));
        if (to !== undefined) moved.set(repository(at), to);
      } else if (words[i] === "push") {
        found.push({ dir: at, args: words.slice(i + 1), branch: moved.get(repository(at)) });
      }
    }
  }
  return found;
}

// True where the repository's settings carry the rule `setup` writes.
function guarded(dir) {
  const root = git(dir, "rev-parse", "--show-toplevel");
  if (!root) return false;
  return ["settings.json", "settings.local.json"].some((file) => {
    try {
      return JSON.parse(readFileSync(join(root, ".claude", file), "utf8")).permissions.deny.includes(SWITCH);
    } catch {
      return false;
    }
  });
}

// Why this push is refused, or null.
function refusal({ dir, args, branch }) {
  let force = false;
  let everything = false;
  const named = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--") {
      named.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith("--force-with-lease") || a === "--force-if-includes") continue;
    if (a === "--force" || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(a)) force = true;
    else if (["--all", "--mirror", "--branches"].includes(a)) everything = true;
    else if (TAKES_VALUE.includes(a)) i++;
    else if (!a.startsWith("-")) named.push(a);
  }

  const unreadable = named.find((word) => /[$`]/.test(word));
  if (unreadable) return `it cannot tell which branch this push updates (\`${unreadable}\`). Name the branch itself.`;

  const [remote = "origin", ...refspecs] = named;
  // The branch the push starts from: the one checked out, or the one a `git switch` earlier in
  // the line leaves – unknown after `git switch -`.
  const current = branch === undefined ? git(dir, "symbolic-ref", "--quiet", "--short", "HEAD") : branch;
  const fromCurrent = !refspecs.length || refspecs.some((spec) => /(^|:)\+?(HEAD|@)$/.test(spec));
  if (current === null && fromCurrent) return "it cannot tell which branch this push starts from, after the `git switch` before it. Push in a command of its own.";
  const head = git(dir, "symbolic-ref", "--quiet", "--short", `refs/remotes/${remote}/HEAD`);
  const kept = head ? [head.slice(remote.length + 1)] : ["main", "master"];

  const updated = [];
  if (!refspecs.length) {
    // No branch named: git pushes the current one, or the one it tracks.
    updated.push(current);
    const tracked = current ? git(dir, "rev-parse", "--abbrev-ref", "--symbolic-full-name", `${current}@{upstream}`) : "";
    if (tracked) updated.push(tracked.slice(tracked.indexOf("/") + 1));
  }
  for (let spec of refspecs) {
    if (spec.startsWith("+")) {
      force = true;
      spec = spec.slice(1);
    }
    let target = spec.includes(":") ? spec.slice(spec.lastIndexOf(":") + 1) : spec;
    if (target === "HEAD" || target === "@") target = current;
    updated.push(target.replace(/^refs\/heads\//, ""));
  }

  const hit = everything ? kept[0] : updated.find((branch) => kept.includes(branch));
  if (hit) return `this push would update \`${hit}\`. Push the ticket's branch and open a pull request: only a merged pull request reaches \`${hit}\` here.`;
  if (force) return "a plain force-push is refused here. After the rebase of a stacked branch: `git push --force-with-lease`, on that branch only.";
  return null;
}

let input = "";
for await (const chunk of process.stdin) input += chunk;

try {
  const { tool_name, tool_input, cwd } = JSON.parse(input);
  const command = tool_input?.command ?? "";
  if (tool_name === "Bash" && /\bgit\b/.test(command) && /\bpush\b/.test(command)) {
    for (const push of pushes(command, cwd ?? process.cwd())) {
      if (!guarded(push.dir)) continue;
      const why = refusal(push);
      if (why) {
        console.error(`mehmetcinar-skills: ${why}`);
        process.exit(2);
      }
    }
  }
} catch {
  // Let the call through.
}
process.exit(0);
