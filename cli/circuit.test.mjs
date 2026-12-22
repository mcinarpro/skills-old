// Run: node --test cli/circuit.test.mjs
// Each case hands the code what GitHub would answer, written here, and reads what it makes of it.
// No call leaves this file.

import { test } from "node:test";
import assert from "node:assert/strict";
import { ago, blockersIn, closes, conflictsOf, lineText, readChecks, readQuestion, readReview, repositoryOf, stateText, stationOf, ticketsOf, withSeen } from "./circuit.mjs";

const HEAD = "1bcefaf2c0ffee00000000000000000000000000";
const issue = (number, title, more = {}) => ({ number, title, labels: [{ name: "ready" }], assignees: [], body: "", ...more });
const pull = (number, closing, more = {}) => ({ number, title: `feat: ticket ${closing}`, body: `Closes #${closing}`, draft: false, head: { ref: `${closing}-a-ticket`, sha: HEAD }, ...more });
const comment = (body, created_at = "2026-12-22T10:00:00Z") => ({ body, created_at });
const HOLDS = comment("## Review\n\n**Verdict:** holds – at `1bcefaf`\n\n### Does not hold\n\nNothing.");
const DOES_NOT = comment("## Review\n\n**Verdict:** does not hold – at `1bcefaf`\n\n### Does not hold\n\n- `quote.js:7` – rounds up");
const GREEN = [{ name: "test", status: "completed", conclusion: "success" }];

test("a repository is read from any form of remote", () => {
  assert.equal(repositoryOf("https://github.com/octocat/skills.git\n"), "octocat/skills");
  assert.equal(repositoryOf("git@github.com:octocat/skills.git"), "octocat/skills");
  assert.equal(repositoryOf("http://proxy@127.0.0.1:4318/git/octocat/skills"), "octocat/skills");
  assert.equal(repositoryOf(""), null);
});

test("a pull request closes the issue its body names, else the one its branch starts with", () => {
  assert.equal(closes({ body: "Closes #14\n\n## What changes", head: { ref: "x" } }), 14);
  assert.equal(closes({ body: "fixes #9", head: { ref: "14-contact-form" } }), 9);
  assert.equal(closes({ body: "", head: { ref: "14-contact-form" } }), 14);
  assert.equal(closes({ body: null, head: { ref: "dependabot/npm/x" } }), null);
  // A revert finishes nothing: the ticket it takes back is open again.
  assert.equal(closes({ body: "Reverts #21", head: { ref: "revert-21-14-contact-form" } }), null);
});

test("blockers are read under their heading only", () => {
  assert.deepEqual(blockersIn("See #3.\n\n## Blocked by\n\n- #12\n- #14 the form\n\n## Done when\n\n#99"), [12, 14]);
  assert.deepEqual(blockersIn("No such section, though #7 is named."), []);
});

test("the last review counts, and an answer to it is not one", () => {
  const answer = comment("## Answer to the review\n\n- fixed in `1bcefaf`");
  assert.deepEqual(readReview([comment("## Review\n\n**Verdict:** does not hold"), answer, HOLDS], HEAD), { verdict: "holds", at: "1bcefaf", current: true, answered: false });
  assert.equal(readReview([answer], HEAD), null);
});

test("an answer written after the last review is seen, with nothing pushed", () => {
  const answer = comment("## Answer to the review\n\n- `quote.js:7` – not fixed: it rounds as the issue says");
  assert.equal(readReview([DOES_NOT, answer], HEAD).answered, true);
  assert.equal(readReview([DOES_NOT, answer, DOES_NOT], HEAD).answered, false);
});

test("a review of an older commit is not the last commit's", () => {
  assert.equal(readReview([comment("## Review\n\n**Verdict:** holds – at `f090a39`")], HEAD).current, false);
});

test("a review that names no commit is dated against the last one", () => {
  const bare = comment("## Review\n\n**Verdict:** does not hold", "2026-12-22T10:00:00Z");
  assert.equal(readReview([bare], HEAD, "2026-12-22T09:00:00Z").current, true);
  assert.equal(readReview([bare], HEAD, "2026-12-22T11:00:00Z").current, false);
});

test("checks are red with one failure, running with one not ended, none with none", () => {
  assert.equal(readChecks(GREEN, []).state, "green");
  assert.equal(readChecks(GREEN, [{ context: "Vercel", state: "failure" }]).state, "red");
  assert.equal(readChecks([{ name: "test", status: "in_progress", conclusion: null }], []).state, "running");
  assert.equal(readChecks([], []).state, "none");
});

test("a question is answered by any comment written after it", () => {
  const asked = comment("## Question\n\n- Which phone was it?", "2026-12-19T10:00:00Z");
  const reply = comment("An iPhone.", "2026-12-20T10:00:00Z");
  assert.deepEqual(readQuestion([comment("it fails"), asked]), { asked_at: "2026-12-19T10:00:00Z", answered: false });
  assert.deepEqual(readQuestion([asked, reply]), { asked_at: "2026-12-19T10:00:00Z", answered: true });
  assert.equal(readQuestion([asked, reply, asked]).answered, false);
  // The label put by hand: nothing says since when, nor what would answer it.
  assert.deepEqual(readQuestion([]), { asked_at: null, answered: false });
});

test("a pull request conflicts when GitHub says so, and not while it has not said", () => {
  assert.deepEqual([conflictsOf({ mergeable: false }), conflictsOf({ mergeable: true }), conflictsOf({ mergeable: null }), conflictsOf({})], [true, false, null, null]);
});

test("a station for each step of the circuit", () => {
  const at = (facts) => stationOf({ ready: true, assigned: false, branch: null, pull: null, review: null, checks: null, blockedBy: [], ...facts });
  const open = { draft: false };
  const holds = { verdict: "holds", at: "1bcefaf", current: true, answered: false };
  assert.deepEqual(at({}), { station: "ready", next: "start" });
  assert.deepEqual(at({ blockedBy: [12] }), { station: "ready", next: "unblock" });
  assert.deepEqual(at({ assigned: true }), { station: "building", next: "build" });
  assert.deepEqual(at({ ready: false, branch: "14-form" }), { station: "building", next: "build" });
  assert.deepEqual(at({ pull: { draft: true } }), { station: "building", next: "build" });
  assert.deepEqual(at({ pull: open }), { station: "review", next: "review" });
  assert.deepEqual(at({ pull: open, review: { ...holds, verdict: "does not hold" } }), { station: "review", next: "fix" });
  assert.deepEqual(at({ pull: open, review: { ...holds, current: false } }), { station: "review", next: "review" });
  assert.deepEqual(at({ pull: open, review: { ...holds, verdict: "does not hold", answered: true } }), { station: "review", next: "review" });
  assert.deepEqual(at({ pull: open, review: holds, checks: { state: "red" } }), { station: "review", next: "repair" });
  assert.deepEqual(at({ pull: open, review: holds, checks: { state: "green" }, conflicts: true }), { station: "review", next: "repair" });
  assert.deepEqual(at({ pull: open, review: holds, checks: { state: "green" }, conflicts: null }), { station: "yours", next: "close" });
  assert.deepEqual(at({ pull: open, review: holds, checks: { state: "running" } }), { station: "review", next: "checks" });
  assert.deepEqual(at({ pull: open, review: holds, checks: { state: "green" } }), { station: "yours", next: "close" });
  assert.deepEqual(at({ pull: open, review: holds, checks: { state: "none" } }), { station: "yours", next: "close" });
  assert.equal(at({ ready: false }), null);
});

// A repository with a ticket at each station, and an idea that is on no one's way.
const FACTS = {
  issues: [
    issue(14, "the contact form sends an email"),
    issue(15, "the gallery shows the photos", { body: "## Blocked by\n\n- #14" }),
    issue(16, "the page of a trade", { assignees: [{ login: "octocat" }] }),
    issue(17, "the header on a phone"),
    issue(18, "the footer"),
    issue(19, "an idea, not specified", { labels: [] }),
  ],
  pulls: [pull(21, 17), pull(22, 18)],
  branches: ["main", "16-trade-page", "17-a-ticket", "18-a-ticket"],
  merged: [{ number: 20, title: "feat: the home page", body: "Closes #12", head: { ref: "12-home" }, merged_at: "2026-12-20T09:00:00Z" }],
  byPull: { 21: { comments: [DOES_NOT], runs: GREEN, statuses: [] }, 22: { comments: [HOLDS], runs: GREEN, statuses: [], conflicts: false, added: 214, removed: 38 } },
  blockers: {},
};
const NOW = new Date("2026-12-22T12:00:00Z").getTime();

test("the line puts each ticket at its station", () => {
  const { tickets, landed, others } = ticketsOf(FACTS);
  assert.deepEqual(tickets.map((t) => [t.issue, t.station, t.next]), [[14, "ready", "start"], [15, "ready", "unblock"], [16, "building", "build"], [17, "review", "fix"], [18, "yours", "close"]]);
  assert.deepEqual(tickets[1].blocked_by, [14]);
  assert.equal(tickets[2].branch, "16-trade-page");
  assert.deepEqual(tickets[4].pull_request, { number: 22, head: HEAD, draft: false, added: 214, removed: 38 });
  assert.deepEqual([tickets[3].conflicts, tickets[4].conflicts, tickets[0].conflicts], [null, false, null]);
  assert.deepEqual(landed, [{ issue: 12, title: "feat: the home page", pull_request: 20, merged_at: "2026-12-20T09:00:00Z" }]);
  assert.equal(others, 1);
});

test("a blocker that is closed blocks nothing, and GitHub's own blockers count", () => {
  const facts = { ...FACTS, issues: [issue(15, "the gallery", { body: "## Blocked by\n\n- #2" }), issue(30, "another"), issue(31, "a third")], pulls: [], blockers: { 31: [30] } };
  const { tickets } = ticketsOf(facts);
  assert.deepEqual(tickets.map((t) => [t.issue, t.next]), [[15, "start"], [30, "start"], [31, "unblock"]]);
});

test("the line as text", () => {
  assert.equal(
    lineText(ticketsOf(FACTS), NOW),
    [
      "To sort",
      "  #19   an idea, not specified",
      "Ready",
      "  #14   the contact form sends an email",
      "  #15   the gallery shows the photos     blocked by #14",
      "Building",
      "  #16   the page of a trade              branch 16-trade-page, octocat",
      "Review",
      "  #17   the header on a phone            pull request #21 – the review does not hold",
      "Yours",
      "  #18   the footer                       pull request #22 – review holds, checks green",
      "Landed",
      "  #12   feat: the home page              2 days ago",
    ].join("\n"),
  );
  assert.equal(lineText({ tickets: [], landed: [], aside: [], others: 0 }, NOW), "No ticket is on its way.");
});

test("one ticket as text, with what to run next", () => {
  const { tickets } = ticketsOf(FACTS, 18);
  assert.equal(
    stateText(tickets[0]),
    ["#18  the footer", "station       Yours", "pull request  #22, branch 18-a-ticket, at 1bcefaf", "checks        green – 1 of 1", "review        holds – at 1bcefaf, the last commit", "next          ready to close: /mehmetcinar-skills:close 18"].join("\n"),
  );
  assert.match(stateText(ticketsOf(FACTS, 17).tickets[0]), /next          \/mehmetcinar-skills:fix 17, in the session that built it$/);
  assert.match(stateText(ticketsOf(FACTS, 15).tickets[0]), /blocked by    #14\nnext          nothing, until #14 is closed$/);
});

test("a landed ticket is read by the day", () => {
  assert.equal(ago("2026-12-22T09:00:00Z", NOW), "today");
  assert.equal(ago("2026-12-21T09:00:00Z", NOW), "yesterday");
  assert.equal(ago("2026-12-12T09:00:00Z", NOW), "10 days ago");
});

test("a review that holds does not close a ticket that conflicts with main, or whose check fails", () => {
  const about = (more) => ({ ...FACTS, byPull: { ...FACTS.byPull, 22: { ...FACTS.byPull[22], ...more } } });
  const conflicting = ticketsOf(about({ conflicts: true }), 18).tickets[0];
  assert.deepEqual([conflicting.station, conflicting.next], ["review", "repair"]);
  assert.match(stateText(conflicting), /conflicts     with main\n[\s\S]*next          the session that built it merges origin\/main into the branch, then \/mehmetcinar-skills:review 18 again$/);
  assert.match(lineText(ticketsOf(about({ conflicts: true })), NOW), /#18 .* pull request #22 – review holds, but it conflicts with main/);
  const failing = ticketsOf(about({ runs: [{ name: "test", status: "completed", conclusion: "failure" }] }), 18).tickets[0];
  assert.match(stateText(failing), /checks        red – test\n[\s\S]*next          the session that built it makes the check pass, then/);
});

test("a ticket merged with its issue left open is landed, and is not to start again", () => {
  const merged = (number, closing, day) => ({ number, title: `feat: ticket ${closing}`, body: "", head: { ref: `${closing}-a-ticket` }, merged_at: `2026-12-${day}T09:00:00Z` });
  // #14 was merged by its branch's name alone, a week ago, and six tickets landed since.
  const facts = { ...FACTS, merged: [merged(46, 6, 21), merged(45, 5, 20), merged(44, 4, 19), merged(43, 3, 18), merged(42, 2, 17), merged(41, 1, 16), merged(40, 14, 15)] };
  const { tickets, landed, aside, others } = ticketsOf(facts);
  assert.equal(tickets.some((ticket) => ticket.issue === 14), false);
  assert.deepEqual(landed.map((one) => one.issue), [6, 5, 4, 3, 2, 14]);
  assert.equal(landed.at(-1).issue_open, true);
  assert.equal(others, 1);
  assert.match(lineText({ tickets, landed, aside, others }, NOW), /#14 .* 7 days ago – its issue is still open/);
  // An open pull request on it: the work goes on, the old merge says nothing.
  assert.equal(ticketsOf({ ...facts, pulls: [pull(50, 14)] }).tickets.find((ticket) => ticket.issue === 14).station, "review");
});

test("asked for by its number, an issue that is not ready still says who has it and what blocks it", () => {
  const facts = { ...FACTS, issues: [...FACTS.issues, issue(23, "a page not specified yet", { labels: [], assignees: [{ login: "octocat" }], body: "## Blocked by\n\n- #14" })] };
  assert.equal(ticketsOf(facts).tickets.some((ticket) => ticket.issue === 23), false);
  assert.equal(
    stateText(ticketsOf(facts, 23).tickets[0]),
    ["#23  a page not specified yet", "station       none – to sort", "blocked by    #14", "assigned to   octocat", "next          /mehmetcinar-skills:triage 23"].join("\n"),
  );
});

test("an answer to a review that does not hold sends the ticket back to the reviewer", () => {
  const answer = comment("## Answer to the review\n\n- not fixed, and why");
  const facts = { ...FACTS, byPull: { ...FACTS.byPull, 21: { ...FACTS.byPull[21], comments: [DOES_NOT, answer] } } };
  const ticket = ticketsOf(facts, 17).tickets[0];
  assert.equal(ticket.next, "review");
  assert.match(lineText(ticketsOf(facts), NOW), /#17 .* pull request #21 – waits for a review of the builder's answer/);
  assert.match(stateText(ticket), /review        does not hold – at 1bcefaf, the last commit, answered since by the builder\nnext          \/mehmetcinar-skills:review 17,/);
});

test("an issue opened again after its merge is a ticket again, not one to close", () => {
  const merged = [{ number: 40, title: "feat: ticket 14", body: "Closes #14", head: { ref: "14-a-ticket" }, merged_at: "2026-12-21T09:00:00Z" }];
  const again = issue(14, "the contact form sends an email", { state_reason: "reopened", assignees: [{ login: "octocat" }] });
  const facts = { ...FACTS, issues: [again, ...FACTS.issues.slice(1)], merged, branches: [...FACTS.branches, "14-the-bug-after"] };
  const { tickets, landed } = ticketsOf(facts);
  assert.deepEqual([tickets.find((ticket) => ticket.issue === 14).station, landed[0].issue_open], ["building", undefined]);
  assert.match(stateText(ticketsOf(facts, 14).tickets[0]), /station       Building\n[\s\S]*next          the session that builds it ships it$/);
});

// What is on no one's way: raw, waiting for an answer or answered since, and a spec.
const label = (...names) => ({ labels: names.map((name) => ({ name })) });
const ASIDE = {
  ...FACTS,
  issues: [
    ...FACTS.issues,
    issue(24, "the form fails on a phone", label("bug", "waiting")),
    issue(25, "the photos are slow", label("waiting")),
    issue(26, "a site for the solar panels", label("spec")),
  ],
  comments: {
    24: [comment("## Question\n\n- Which phone?", "2026-12-19T10:00:00Z"), comment("An iPhone.", "2026-12-21T10:00:00Z")],
    25: [comment("## Question\n\n- On which page?", "2026-12-19T10:00:00Z")],
  },
};

test("an issue on no one's way is to sort, waits for an answer, or is a spec", () => {
  const { aside, others } = ticketsOf(ASIDE);
  assert.deepEqual(aside, [
    { issue: 19, title: "an idea, not specified", kind: "to sort", asked_at: null, answered: false },
    { issue: 24, title: "the form fails on a phone", kind: "to sort", asked_at: "2026-12-19T10:00:00Z", answered: true },
    { issue: 25, title: "the photos are slow", kind: "waiting", asked_at: "2026-12-19T10:00:00Z", answered: false },
    { issue: 26, title: "a site for the solar panels", kind: "spec", asked_at: null, answered: false },
  ]);
  assert.equal(others, 4);
});

test("the line opens with what is to sort, and ends with the specs", () => {
  const rows = lineText(ticketsOf(ASIDE), NOW).split("\n");
  assert.deepEqual(rows.slice(0, 6), [
    "To sort",
    "  #19   an idea, not specified",
    "  #24   the form fails on a phone        answered since the question",
    "Waiting",
    "  #25   the photos are slow              asked 3 days ago",
    "Ready",
  ]);
  assert.equal(rows.at(-1), "Open specs: #26.");
});

test("a repository with nothing but raw issues still names them", () => {
  const facts = { ...FACTS, issues: [issue(19, "an idea", { labels: [] })], pulls: [], merged: [] };
  assert.equal(lineText(ticketsOf(facts), NOW), "No ticket is on its way.\nTo sort\n  #19   an idea");
});

test("work under way counts more than a label left behind", () => {
  const facts = { ...ASIDE, issues: [issue(16, "the page of a trade", label("waiting")), issue(17, "the header", label("ready", "waiting"))], pulls: [], branches: ["16-trade-page"] };
  const { tickets, aside } = ticketsOf(facts);
  assert.deepEqual([tickets.map((ticket) => ticket.station), aside], [["ready", "building"], []]);
});

test("asked for by its number, an issue on no one's way says what to run", () => {
  const text = (n) => stateText(ticketsOf(ASIDE, n).tickets[0]);
  assert.match(text(24), /station       none – to sort, answered since the question\nnext          \/mehmetcinar-skills:triage 24$/);
  assert.match(text(25), /station       none – waits for the answer to its question\nnext          the answer, then \/mehmetcinar-skills:triage 25$/);
  assert.match(text(26), /station       none – a spec, cut into tickets\nnext          \/mehmetcinar-skills:tickets 26, if it is not cut yet$/);
  // A program that knew no such issue finds what it found before.
  const { station, next } = ticketsOf(ASIDE, 24).tickets[0];
  assert.deepEqual([station, next], [null, null]);
});

test("asked for by its number, the issue itself is believed over a list that lags", () => {
  const written = issue(31, "written a second ago", { state: "open", labels: [] });
  const numbers = (issues) => issues.map((one) => one.number);
  // Not in the list yet: it is added, and is a ticket to sort – not a closed issue.
  const facts = { ...FACTS, issues: withSeen(FACTS.issues, written) };
  assert.equal(numbers(facts.issues).includes(31), true);
  assert.match(stateText(ticketsOf(facts, 31).tickets[0]), /station       none – to sort/);
  // Closed a second ago, and still in the list: it is taken out.
  assert.equal(numbers(withSeen(FACTS.issues, { ...FACTS.issues[0], state: "closed" })).includes(14), false);
  // In the list with old labels: the issue itself replaces its line.
  const labelled = withSeen(FACTS.issues, { ...FACTS.issues[5], state: "open", labels: [{ name: "ready" }] });
  assert.equal(ticketsOf({ ...FACTS, issues: labelled }, 19).tickets[0].station, "ready");
});

test("an issue labelled grill is to think through, and no longer to sort", () => {
  const facts = {
    ...ASIDE,
    issues: [...ASIDE.issues, issue(27, "customers pay online", label("grill")), issue(28, "a second language", label("grill", "waiting")), issue(29, "a shop", label("grill", "spec"))],
    comments: { ...ASIDE.comments, 28: [comment("## Question\n\n- Which one?", "2026-12-19T10:00:00Z")] },
  };
  const { aside, others } = ticketsOf(facts);
  // A question not answered waits, and a spec stays a spec, whatever else the issue carries.
  assert.deepEqual(aside.slice(4).map((one) => [one.issue, one.kind]), [[27, "grill"], [28, "waiting"], [29, "spec"]]);
  assert.equal(others, 7);
  const rows = lineText(ticketsOf(facts), NOW).split("\n");
  assert.deepEqual(rows.slice(0, 4), ["To sort", "  #19   an idea, not specified", "  #24   the form fails on a phone        answered since the question", "Waiting"]);
  assert.equal(rows.some((row) => row.startsWith("  #27")), false);
  assert.deepEqual(rows.slice(-2), ["To think through: #27.", "Open specs: #26, #29."]);
  assert.match(stateText(ticketsOf(facts, 27).tickets[0]), /station       none – to think through\nnext          \/mehmetcinar-skills:grill #27$/);
  // Agreed since: the label left behind does not hold a ticket back.
  assert.equal(ticketsOf({ ...FACTS, issues: [issue(30, "agreed since", label("ready", "grill"))], pulls: [], merged: [] }).tickets[0].station, "ready");
});
