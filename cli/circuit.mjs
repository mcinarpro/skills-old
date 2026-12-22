#!/usr/bin/env node
// circuit – where the tickets of a repository stand on their way to main.
//
//   circuit line [--json] [--repo <owner>/<name>]        every ticket on its way, station by station
//   circuit state <n> [--json] [--repo <owner>/<name>]   one ticket: its pull request, checks, review
//
// It reads what the skills write – the labels `ready`, `waiting`, `grill` and `spec`, a branch
// `<n>-<slug>`, `Closes #<n>`, the `## Review` and `## Question` comments – and changes nothing.
// A format that changes in a skill changes here in the same commit.
//
// Why a program and not more lines in the skills: a session works these facts out with four to six
// calls, its own way each time, and a second way where `gh`'s own commands are refused, as in a
// cloud session. This asks GitHub through `gh api` alone, which works in both. A session reads its
// text; a program – a window that draws the tickets – reads its JSON.
//
// A skill runs it by its path in the plugin: claude.ai refuses a plugin that keeps a bin folder.

import { execFile } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const STATIONS = ["ready", "building", "review", "yours", "landed"];
const TITLES = { ready: "Ready", building: "Building", review: "Review", yours: "Yours", landed: "Landed" };
const LANDED_SHOWN = 5;

const USAGE = `circuit – where the tickets of a repository stand on their way to main

  circuit line                every ticket on its way, station by station
  circuit state <n>           one ticket, by its issue's number or its pull request's

  --json                      the same as JSON, for a program
  --repo <owner>/<name>       another repository than the one of this folder

Stations: Ready – labelled ready, nobody on it. Building – assigned, or a branch <n>-<slug>.
Review – a pull request closes it. Yours – its review holds at the last commit and no check
fails. Landed – merged.

Before them: To sort – an open issue that is no ticket yet, or whose question was answered.
Waiting – labelled waiting, its question not answered. After them: To think through –
labelled grill – and the open specs, each on one line.`;

// ---------------------------------------------------------------------------------------------
// What GitHub's answers say – no call here, so each is tested on written answers.

/** `owner/name` from a remote's address, whatever its form: https, ssh, or a proxy's. */
export function repositoryOf(url) {
  const found = url.trim().replace(/\/$/, "").replace(/\.git$/, "").match(/([^/:]+)\/([^/]+)$/);
  return found ? `${found[1]}/${found[2]}` : null;
}

/** The issue a pull request closes: the one its body names, else the one its branch starts with. */
export function closes(pull) {
  const named = (pull.body ?? "").match(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+#(\d+)/i);
  if (named) return Number(named[1]);
  const led = (pull.head?.ref ?? "").match(/^(\d+)-/);
  return led ? Number(led[1]) : null;
}

/** The issues a body lists under `## Blocked by`. */
export function blockersIn(body) {
  const section = (body ?? "").match(/^## Blocked by\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m);
  return section ? [...section[1].matchAll(/#(\d+)/g)].map((found) => Number(found[1])) : [];
}

/** The last review of a pull request – the `## Review` comment the review skill writes – with its
 * verdict, the commit it names, whether that is still the pull request's last one, and whether
 * the builder answered it since. A review that names no commit is the last one's when it was
 * written after it. */
export function readReview(comments, head, headDate) {
  const lastOf = (heading) => comments.findLastIndex((comment) => heading.test((comment.body ?? "").trim()));
  const where = lastOf(/^## Review\b/);
  if (where < 0) return null;
  const last = comments[where];
  const line = last.body.match(/\*\*Verdict:\*\*([^\n]*)/i)?.[1] ?? "";
  const verdict = /does not hold/i.test(line) ? "does not hold" : /holds/i.test(line) ? "holds" : null;
  const at = line.match(/`([0-9a-f]{7,40})`/i)?.[1] ?? null;
  const current = at ? head.startsWith(at) : headDate ? last.created_at >= headDate : false;
  // The fix skill answers in a comment, and pushes nothing where it disagrees.
  const answered = lastOf(/^## Answer to the review\b/) > where;
  return { verdict, at, current, answered };
}

/** The last question asked on an issue – the `## Question` comment the triage skill writes – with
 * whether anything was written since: any comment is an answer to read. */
export function readQuestion(comments) {
  const where = comments.findLastIndex((comment) => /^## Question\b/.test((comment.body ?? "").trim()));
  return { asked_at: comments[where]?.created_at ?? null, answered: where >= 0 && where < comments.length - 1 };
}

/** What an open issue on no one's way is: `spec`, `waiting`, `grill` – to think through before it
 * is a ticket – or `to sort`: anything else, and one whose question was answered. Its other labels,
 * such as `bug`, say nothing of that. */
export function asideOf(issue, comments) {
  const has = (name) => issue.labels.some((label) => label.name === name);
  const question = has("waiting") ? readQuestion(comments ?? []) : { asked_at: null, answered: false };
  const kind = has("spec") ? "spec" : has("waiting") && !question.answered ? "waiting" : has("grill") ? "grill" : "to sort";
  return { issue: issue.number, title: issue.title, kind, ...question };
}

/** A commit's checks, GitHub's runs and the statuses a host such as Vercel reports, as one word:
 * red if one fails, running if one has not ended, green otherwise, none when there is none. */
export function readChecks(runs, statuses) {
  const all = [
    ...runs.map((run) => ({ name: run.name, state: run.status !== "completed" ? "running" : ["success", "neutral", "skipped"].includes(run.conclusion) ? "green" : "red" })),
    ...statuses.map((status) => ({ name: status.context, state: status.state === "success" ? "green" : status.state === "pending" ? "running" : "red" })),
  ];
  const state = !all.length ? "none" : all.some((one) => one.state === "red") ? "red" : all.some((one) => one.state === "running") ? "running" : "green";
  return { state, runs: all };
}

/** The open issues, with the one asked for by its number as GitHub gave it alone. Its list of
 * open issues lags some seconds behind an issue just written, opened or closed, so the issue
 * itself is believed. */
export function withSeen(issues, seen) {
  const others = issues.filter((issue) => issue.number !== seen.number);
  return seen.state === "open" ? [...others, seen] : others;
}

/** Whether a pull request conflicts with main. GitHub works it out when first asked and answers
 * null until it has: unknown, which is not a conflict. */
export const conflictsOf = (pull) => (pull.mergeable === null || pull.mergeable === undefined ? null : !pull.mergeable);

/** Where a ticket stands, and what it waits for:
 * `start`, `unblock`, `build`, `review`, `fix`, `repair`, `checks` or `close`. Null: not on its
 * way. */
export function stationOf({ ready, assigned, branch, pull, review, checks, conflicts, blockedBy }) {
  if (pull && !pull.draft) {
    if (review?.current && review.verdict === "holds") {
      // Nothing merges over a conflict with main or a failing check. What mends it is new code:
      // the builder's to write and the reviewer's to read – not the fix skill's, which stays
      // within a review.
      if (conflicts || checks?.state === "red") return { station: "review", next: "repair" };
      if (checks?.state === "running") return { station: "review", next: "checks" };
      return { station: "yours", next: "close" };
    }
    if (review?.current && review.verdict === "does not hold" && !review.answered) return { station: "review", next: "fix" };
    // No review, commits pushed since, or an answer to it: a fix is code nobody has read.
    return { station: "review", next: "review" };
  }
  if (pull || branch || (ready && assigned)) return { station: "building", next: "build" };
  if (ready) return { station: "ready", next: blockedBy.length ? "unblock" : "start" };
  return null;
}

/** Every ticket on its way, from what GitHub answered: the open issues, the open pull requests,
 * the branches, the last pull requests merged, for each pull request its comments and checks, and the comments of
 * each issue labelled `waiting`. `only` keeps one issue. */
export function ticketsOf(facts, only) {
  const open = new Set(facts.issues.map((issue) => issue.number));
  const pullOf = new Map();
  for (const pull of facts.pulls) {
    const issue = closes(pull);
    if (issue !== null && !pullOf.has(issue)) pullOf.set(issue, pull);
  }
  // Merged, and its issue left open – the pull request named no issue, or landed elsewhere than
  // on main: the work is done, and not to be started again. An issue opened again after its
  // merge is another matter: there is work on it, and it stands where that work is.
  const left = new Set(facts.issues.filter((issue) => issue.state_reason !== "reopened").map((issue) => issue.number));
  const mergedOf = new Map();
  for (const pull of facts.merged) {
    const issue = closes(pull);
    if (issue !== null && left.has(issue) && !pullOf.has(issue) && !mergedOf.has(issue)) mergedOf.set(issue, pull.number);
  }
  const tickets = [];
  const beside = [];
  for (const issue of facts.issues) {
    if ((only !== undefined && issue.number !== only) || mergedOf.has(issue.number)) continue;
    const pull = pullOf.get(issue.number);
    const branch = pull?.head.ref ?? facts.branches.find((name) => name.startsWith(`${issue.number}-`)) ?? null;
    const about = pull ? facts.byPull?.[pull.number] : undefined;
    const review = about ? readReview(about.comments, pull.head.sha, about.headDate) : null;
    const checks = about ? readChecks(about.runs, about.statuses) : null;
    const blockedBy = [...new Set([...blockersIn(issue.body).filter((n) => open.has(n)), ...(facts.blockers?.[issue.number] ?? [])])].sort((a, b) => a - b);
    const assignees = (issue.assignees ?? []).map((who) => who.login);
    const conflicts = about?.conflicts ?? null;
    const where = stationOf({ ready: issue.labels.some((label) => label.name === "ready"), assigned: assignees.length > 0, branch, pull, review, checks, conflicts, blockedBy });
    // Asked for by its number, an issue that is not on its way still says who has it and what
    // blocks it.
    const aside = where ? null : asideOf(issue, facts.comments?.[issue.number]);
    if (aside && only === undefined) {
      beside.push(aside);
      continue;
    }
    tickets.push({
      issue: issue.number,
      title: issue.title,
      ...(where ?? { station: null, next: null }),
      blocked_by: blockedBy,
      assignees,
      branch,
      pull_request: pull ? { number: pull.number, head: pull.head.sha, draft: Boolean(pull.draft), added: about?.added ?? null, removed: about?.removed ?? null } : null,
      checks,
      review,
      conflicts,
      ...(aside ? { aside } : {}),
    });
  }
  beside.sort((a, b) => a.issue - b.issue);
  tickets.sort((a, b) => STATIONS.indexOf(a.station) - STATIONS.indexOf(b.station) || a.issue - b.issue);
  const landed = facts.merged
    .map((pull) => ({ issue: closes(pull), title: pull.title, pull_request: pull.number, merged_at: pull.merged_at }))
    .filter((one) => one.issue !== null && (only === undefined || one.issue === only))
    .map((one) => (mergedOf.get(one.issue) === one.pull_request ? { ...one, issue_open: true } : one))
    // The last ones, and any whose issue is still to close.
    .filter((one, place) => only !== undefined || place < LANDED_SHOWN || one.issue_open);
  return { tickets, landed, aside: beside, others: beside.length };
}

// ---------------------------------------------------------------------------------------------
// What is printed.

const short = (sha) => sha.slice(0, 7);
const clip = (text, width) => (text.length > width ? `${text.slice(0, width - 1)}…` : text);

/** How long ago, in days: a landed ticket is read by the day. */
export function ago(date, now) {
  const days = Math.floor((now - new Date(date).getTime()) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

/** What a ticket waits for, in a few words. */
export function waitsFor(ticket) {
  const pull = ticket.pull_request ? `pull request #${ticket.pull_request.number}` : "";
  switch (ticket.next) {
    case "start":
      return "";
    case "unblock":
      return `blocked by ${ticket.blocked_by.map((n) => `#${n}`).join(", ")}`;
    case "build":
      return [ticket.branch ? `branch ${ticket.branch}` : "no branch pushed yet", ...ticket.assignees].join(", ");
    case "review":
      return `${pull} – waits for a review${!ticket.review ? "" : !ticket.review.current ? " of what changed since the last one" : ticket.review.answered ? " of the builder's answer" : ""}`;
    case "fix":
      return `${pull} – the review does not hold`;
    case "repair":
      return `${pull} – review holds, but ${ticket.conflicts ? "it conflicts with main" : "a check fails"}`;
    case "checks":
      return `${pull} – review holds, checks still running`;
    default:
      return `${pull} – review holds, ${ticket.checks?.state === "green" ? "checks green" : "no check"}`;
  }
}

/** The Line as text: what is to sort, then each station and its tickets, then what is parked. */
export function lineText({ tickets, landed, aside }, now) {
  const rows = [];
  const of = (kind) => aside.filter((one) => one.kind === kind);
  const [toSort, waiting, specs] = [of("to sort"), of("waiting"), of("spec")];
  const width = Math.min(52, Math.max(0, ...[...tickets, ...landed, ...toSort, ...waiting].map((t) => t.title.length)));
  const row = (issue, title, words) => `  ${`#${issue}`.padEnd(5)} ${clip(title, width).padEnd(width)}  ${words}`.trimEnd();
  if (!tickets.length) rows.push("No ticket is on its way.");
  if (toSort.length) rows.push("To sort", ...toSort.map((one) => row(one.issue, one.title, one.answered ? "answered since the question" : "")));
  if (waiting.length) rows.push("Waiting", ...waiting.map((one) => row(one.issue, one.title, one.asked_at ? `asked ${ago(one.asked_at, now)}` : "")));
  for (const station of STATIONS) {
    const here = station === "landed" ? landed : tickets.filter((ticket) => ticket.station === station);
    if (!here.length) continue;
    rows.push(TITLES[station]);
    for (const one of here) rows.push(station === "landed" ? row(one.issue, one.title, `${ago(one.merged_at, now)}${one.issue_open ? " – its issue is still open" : ""}`) : row(one.issue, one.title, waitsFor(one)));
  }
  const numbers = (some) => some.map((one) => `#${one.issue}`).join(", ");
  if (of("grill").length) rows.push(`To think through: ${numbers(of("grill"))}.`);
  if (specs.length) rows.push(`Open specs: ${numbers(specs)}.`);
  return rows.join("\n");
}

/** The skill to run next, or what stands in the way. */
function nextWords(ticket) {
  const n = ticket.issue;
  switch (ticket.next) {
    case "start":
      return `/mehmetcinar-skills:start ${n}`;
    case "unblock":
      return `nothing, until ${ticket.blocked_by.map((b) => `#${b}`).join(", ")} ${ticket.blocked_by.length === 1 ? "is" : "are"} closed`;
    case "build":
      return "the session that builds it ships it";
    case "review":
      return `/mehmetcinar-skills:review ${n}, in another session than the one that built it`;
    case "fix":
      return `/mehmetcinar-skills:fix ${n}, in the session that built it`;
    case "repair":
      return `the session that built it ${ticket.conflicts ? "merges origin/main into the branch" : "makes the check pass"}, then /mehmetcinar-skills:review ${n} again`;
    case "checks":
      return "wait for the checks to end";
    case null:
      if (ticket.aside.kind === "spec") return `/mehmetcinar-skills:tickets ${n}, if it is not cut yet`;
      if (ticket.aside.kind === "grill") return `/mehmetcinar-skills:grill #${n}`;
      return `${ticket.aside.kind === "waiting" ? "the answer, then " : ""}/mehmetcinar-skills:triage ${n}`;
    default:
      return `ready to close: /mehmetcinar-skills:close ${n}`;
  }
}

/** What an issue on no one's way is, in a few words. */
const asideWords = ({ kind, answered }) => (kind === "spec" ? "a spec, cut into tickets" : kind === "waiting" ? "waits for the answer to its question" : kind === "grill" ? "to think through" : answered ? "to sort, answered since the question" : "to sort");

/** One ticket as text. */
export function stateText(ticket) {
  const rows = [`#${ticket.issue}  ${ticket.title}`];
  const say = (name, words) => rows.push(`${name.padEnd(13)} ${words}`);
  say("station", ticket.station ? TITLES[ticket.station] : `none – ${asideWords(ticket.aside)}`);
  if (ticket.blocked_by.length) say("blocked by", ticket.blocked_by.map((n) => `#${n}`).join(", "));
  if (ticket.assignees.length) say("assigned to", ticket.assignees.join(", "));
  if (ticket.pull_request) say("pull request", `#${ticket.pull_request.number}${ticket.pull_request.draft ? ", a draft" : ""}, branch ${ticket.branch}, at ${short(ticket.pull_request.head)}`);
  else if (ticket.branch) say("branch", ticket.branch);
  if (ticket.conflicts) say("conflicts", "with main");
  if (ticket.checks) {
    const failing = ticket.checks.runs.filter((run) => run.state === "red").map((run) => run.name);
    const passed = ticket.checks.runs.filter((run) => run.state === "green").length;
    say("checks", ticket.checks.state === "none" ? "none" : ticket.checks.state === "red" ? `red – ${failing.join(", ")}` : `${ticket.checks.state} – ${passed} of ${ticket.checks.runs.length}`);
  }
  if (ticket.pull_request) {
    const review = ticket.review;
    say("review", !review ? "none yet" : `${review.verdict ?? "no verdict read"} – ${review.at ? `at ${review.at}, ` : ""}${review.current ? "the last commit" : "an older commit: reviewed again after a fix"}${review.current && review.answered ? ", answered since by the builder" : ""}`);
  }
  say("next", nextWords(ticket));
  return rows.join("\n");
}

// ---------------------------------------------------------------------------------------------
// The calls.

const run = (file, args) =>
  new Promise((done, fail) => {
    execFile(file, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }, (error, out, err) => {
      if (!error) return done(out);
      fail(new Error(error.code === "ENOENT" ? `\`${file}\` is needed, and not found` : (err || error.message).trim().split("\n")[0]));
    });
  });

const gh = async (path) => JSON.parse(await run("gh", ["api", path]));

/** Every page of a list, a hundred at a time. */
async function pages(path) {
  const all = [];
  for (let page = 1; ; page++) {
    const some = await gh(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    all.push(...some);
    if (some.length < 100) return all;
  }
}

/** A pull request by itself: the list leaves out what it changed and whether it conflicts with
 * main – which GitHub works out when first asked, and may not have yet. */
async function whole(repo, number) {
  for (let asked = 1; ; asked++) {
    const pull = await gh(`repos/${repo}/pulls/${number}`);
    if (pull.mergeable !== null || asked === 3) return pull;
    await new Promise((later) => setTimeout(later, 1000));
  }
}

/** What GitHub says of a repository's tickets – of one alone, with `only`, and that issue as
 * it was fetched by its number. */
async function collect(repo, only, seen) {
  const [listed, pulls, branches, closed] = await Promise.all([
    pages(`repos/${repo}/issues?state=open`),
    pages(`repos/${repo}/pulls?state=open`),
    pages(`repos/${repo}/branches`),
    gh(`repos/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=30`),
  ]);
  const facts = {
    // GitHub lists pull requests among the issues.
    issues: listed.filter((issue) => !issue.pull_request),
    pulls,
    branches: branches.map((branch) => branch.name),
    merged: closed.filter((pull) => pull.merged_at).sort((a, b) => (a.merged_at < b.merged_at ? 1 : -1)),
    byPull: {},
    blockers: {},
    comments: {},
  };
  if (seen) facts.issues = withSeen(facts.issues, seen);

  const wanted = (issue) => only === undefined || issue === only;
  await Promise.all([
    ...facts.pulls
      .filter((pull) => closes(pull) !== null && wanted(closes(pull)))
      .map(async (pull) => {
        const sha = pull.head.sha;
        const [comments, runs, status, entire] = await Promise.all([
          pages(`repos/${repo}/issues/${pull.number}/comments`),
          gh(`repos/${repo}/commits/${sha}/check-runs?per_page=100`),
          gh(`repos/${repo}/commits/${sha}/status?per_page=100`),
          whole(repo, pull.number),
        ]);
        const about = { comments, runs: runs.check_runs, statuses: status.statuses, conflicts: conflictsOf(entire), added: entire.additions, removed: entire.deletions };
        // A review that names no commit is dated against the last one.
        const review = readReview(comments, sha);
        if (review && !review.at) about.headDate = (await gh(`repos/${repo}/commits/${sha}`)).commit.committer.date;
        facts.byPull[pull.number] = about;
      }),
    ...facts.issues
      .filter((issue) => wanted(issue.number) && issue.issue_dependencies_summary?.blocked_by > 0)
      .map(async (issue) => {
        const blocking = await gh(`repos/${repo}/issues/${issue.number}/dependencies/blocked_by`);
        facts.blockers[issue.number] = blocking.filter((one) => one.state === "open").map((one) => one.number);
      }),
    ...facts.issues
      .filter((issue) => wanted(issue.number) && issue.comments > 0 && issue.labels.some((label) => label.name === "waiting"))
      .map(async (issue) => {
        facts.comments[issue.number] = await pages(`repos/${repo}/issues/${issue.number}/comments`);
      }),
  ]);
  return facts;
}

/** The repository of this folder, by its remote. */
async function repositoryHere() {
  const url = await run("git", ["remote", "get-url", "origin"]).catch(() => "");
  return repositoryOf(url);
}

export async function main(args) {
  const flags = { json: false, repo: null };
  const words = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--json") flags.json = true;
    else if (args[i] === "--repo") flags.repo = args[++i] ?? "";
    else if (args[i] === "--help" || args[i] === "-h") words.unshift("help");
    else words.push(args[i]);
  }
  const [command, number] = words;
  const print = (text) => process.stdout.write(`${text}\n`);
  if (command === "help" || command === undefined) {
    print(USAGE);
    return command ? 0 : 2;
  }
  if (!["line", "state"].includes(command) || (command === "state" && !/^#?\d+$/.test(number ?? ""))) {
    process.stderr.write(`${USAGE}\n`);
    return 2;
  }

  try {
    const repo = flags.repo ?? (await repositoryHere());
    if (!repo || !/^[^/\s]+\/[^/\s]+$/.test(repo)) throw new Error("no GitHub repository here – name one with --repo <owner>/<name>");

    if (command === "line") {
      const line = ticketsOf(await collect(repo));
      print(flags.json ? JSON.stringify({ repository: repo, ...line }, null, 2) : lineText(line, Date.now()));
      return 0;
    }

    // A pull request's number stands for the issue it closes.
    let n = Number(number.replace("#", ""));
    const asked = await gh(`repos/${repo}/issues/${n}`);
    if (asked.pull_request) {
      const issue = closes(await gh(`repos/${repo}/pulls/${n}`));
      if (issue === null) throw new Error(`pull request #${n} closes no issue`);
      n = issue;
    }
    const issue = asked.pull_request ? await gh(`repos/${repo}/issues/${n}`) : asked;
    const { tickets, landed } = ticketsOf(await collect(repo, n, issue), n);
    // Open, it is a ticket, on its way or not. Else it landed, or was closed with nothing merged.
    const still = Boolean(landed[0]?.issue_open);
    const ticket =
      tickets[0] ??
      (landed[0]
        ? { issue: n, title: issue.title, station: "landed", next: still ? "close" : null, pull_request: landed[0].pull_request, merged_at: landed[0].merged_at, issue_open: still }
        : { issue: n, title: issue.title, station: null, next: null, closed: true });
    if (flags.json) print(JSON.stringify({ repository: repo, ticket }, null, 2));
    else if (ticket.station === "landed") print(`#${n}  ${ticket.title}\nstation       Landed – pull request #${ticket.pull_request}, merged ${ago(ticket.merged_at, Date.now())}${still ? `\nnext          its issue is still open: /mehmetcinar-skills:close ${n}` : ""}`);
    else if (ticket.closed) print(`#${n}  ${ticket.title}\nstation       none – closed, and no merged pull request closes it`);
    else print(stateText(ticket));
    return 0;
  } catch (error) {
    process.stderr.write(`circuit: ${error.message}\n`);
    return 1;
  }
}

// Run as a program, and not when a test imports this file. Windows spells a drive in either case.
const same = (a, b) => (process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b);
let program = false;
try {
  program = same(realpathSync(process.argv[1] ?? ""), fileURLToPath(import.meta.url));
} catch {
  // No file was run: this was imported.
}
if (program) process.exitCode = await main(process.argv.slice(2));
