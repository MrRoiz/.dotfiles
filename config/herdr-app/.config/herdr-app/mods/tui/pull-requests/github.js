// A checkout's pull request as GitHub has it, asked through the gh CLI and its
// login.
import { exec } from "herdr";

const FIELDS = [
  "number",
  "title",
  "url",
  "state",
  "isDraft",
  "mergeable",
  "reviewDecision",
  "statusCheckRollup",
];
// How gh says that the branch has no pull request, or that the repo is not on
// GitHub: it exits 1 for these as for a real failure.
const NO_PULL_REQUEST = /no pull requests found|no git remotes found|none of the git remotes/i;
// https://github.com/<owner>/<repo>/pull/<number>
const URL_REPO = /\/([^/]+)\/pull\/\d+$/;

const PASSED_RESULTS = ["SUCCESS", "SKIPPED", "NEUTRAL"];
const PENDING_RESULTS = ["PENDING", "EXPECTED", "STALE"];

// The pull request of the branch checked out at `root`, as
// { repo, number, title, url, status }, or null when it has none.
export async function fetchPullRequest({ root, machine }) {
  const result = await exec(
    "gh",
    ["pr", "view", "--json", FIELDS.join(",")],
    { cwd: root, on: machine },
  );
  if (result.code !== 0) {
    const reason = result.stderr.trim();
    if (NO_PULL_REQUEST.test(reason)) return null;
    throw new Error(`${reason} (gh pr view in ${root})`);
  }

  const answer = JSON.parse(result.stdout);
  return {
    repo: answer.url.match(URL_REPO)[1],
    number: answer.number,
    title: answer.title,
    url: answer.url,
    status: pullRequestStatus(answer),
  };
}

// What the pull request waits on, the most pressing first: its author
// ("failing" checks, "conflicts", requested "changes"), "running" checks,
// "draft", "review", or nothing ("ready"); or "merged" or "closed".
function pullRequestStatus({ state, isDraft, mergeable, reviewDecision, statusCheckRollup }) {
  if (state === "MERGED") return "merged";
  if (state === "CLOSED") return "closed";

  const outcomes = latestRuns(statusCheckRollup ?? []).map(checkOutcome);
  if (outcomes.includes("failed")) return "failing";
  if (mergeable === "CONFLICTING") return "conflicts";
  if (reviewDecision === "CHANGES_REQUESTED") return "changes";
  if (outcomes.includes("running")) return "running";
  if (isDraft) return "draft";
  if (reviewDecision === "REVIEW_REQUIRED") return "review";
  return "ready";
}

// Each check's latest run: GitHub also lists the runs it replaced, which are
// often cancelled and would read as failures.
function latestRuns(checks) {
  const latest = new Map();
  for (const check of checks) {
    const name = check.context ?? `${check.workflowName}/${check.name}`;
    const known = latest.get(name);
    const isNewer = !known || check.startedAt > known.startedAt;
    if (isNewer) latest.set(name, check);
  }
  return [...latest.values()];
}

// "passed", "running" or "failed", for a check run (it has a status and, once
// completed, a conclusion) or a commit status (it has only a state).
function checkOutcome({ status, conclusion, state }) {
  const isUnfinishedRun = status !== undefined && status !== "COMPLETED";
  const result = conclusion || state;

  if (isUnfinishedRun || PENDING_RESULTS.includes(result)) return "running";
  return PASSED_RESULTS.includes(result) ? "passed" : "failed";
}
