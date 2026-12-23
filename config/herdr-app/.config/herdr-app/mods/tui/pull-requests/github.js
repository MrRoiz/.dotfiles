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
const URL_REPO = /\/([^/]+)\/([^/]+)\/pull\/\d+$/;

// `gh pr view` has no review threads, so they are asked for apart: the newest
// hundred, the most GitHub gives at once, each with who spoke last in it.
const THREADS_QUERY = `
  query($owner: String!, $repo: String!, $number: Int!) {
    repository(owner: $owner, name: $repo) {
      pullRequest(number: $number) {
        author { login }
        reviewThreads(last: 100) {
          nodes {
            isResolved
            comments(last: 1) { nodes { author { login } } }
          }
        }
      }
    }
  }`;

const PASSED_RESULTS = ["SUCCESS", "SKIPPED", "NEUTRAL"];
const PENDING_RESULTS = ["PENDING", "EXPECTED", "STALE"];

// The pull request of the branch checked out at `root`, as
// { repo, number, title, url, status, commentCount }, or null when it has none.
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
  const { number, title, url, state } = answer;
  const [, owner, repo] = url.match(URL_REPO);
  const commentCount = state === "OPEN"
    ? await countUnansweredComments({ owner, repo, number, machine })
    : 0;

  return {
    repo,
    number,
    title,
    url,
    status: pullRequestStatus({ ...answer, commentCount }),
    commentCount,
  };
}

// How many review threads wait on the pull request's author: not resolved, and
// someone else spoke last.
async function countUnansweredComments({ owner, repo, number, machine }) {
  const result = await exec(
    "gh",
    [
      "api",
      "graphql",
      "-f", `query=${THREADS_QUERY}`,
      "-f", `owner=${owner}`,
      "-f", `repo=${repo}`,
      "-F", `number=${number}`,
    ],
    { on: machine },
  );
  if (result.code !== 0) {
    throw new Error(`${result.stderr.trim()} (review threads of ${owner}/${repo}#${number})`);
  }

  const { author, reviewThreads } = JSON.parse(result.stdout).data.repository.pullRequest;
  const unanswered = reviewThreads.nodes.filter(({ isResolved, comments }) => {
    const lastSpeaker = comments.nodes[0]?.author?.login;
    return !isResolved && lastSpeaker !== author?.login;
  });
  return unanswered.length;
}

// What the pull request waits on, the most pressing first: its author
// ("failing" checks, "conflicts", requested "changes", unanswered "comments"),
// "running" checks, "draft", "review", or nothing ("ready"); or "merged" or
// "closed".
function pullRequestStatus({
  state,
  isDraft,
  mergeable,
  reviewDecision,
  statusCheckRollup,
  commentCount,
}) {
  if (state === "MERGED") return "merged";
  if (state === "CLOSED") return "closed";

  const outcomes = latestRuns(statusCheckRollup ?? []).map(checkOutcome);
  if (outcomes.includes("failed")) return "failing";
  if (mergeable === "CONFLICTING") return "conflicts";
  if (reviewDecision === "CHANGES_REQUESTED") return "changes";
  if (commentCount > 0) return "comments";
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
