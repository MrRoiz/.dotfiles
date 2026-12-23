// Keeps every space's pull requests current. Checkouts are looked up often, as
// that is local and an agent may switch branches any time; GitHub is asked
// only when they changed, its last answer is old or an agent stopped working,
// as it may have just pushed or replied.
import { agents, checking, spaces, window } from "herdr";
import { openFolders, findCheckouts } from "./checkouts.js";
import { fetchPullRequest } from "./github.js";

const TICK_MS = 1000;
const CHECKOUTS_MAX_AGE_MS = 10_000;
const ANSWER_MAX_AGE_MS = 60_000;

export class PullRequestFeed {
  constructor(cx) {
    this.bySpace = new Map();
    if (checking()) return;

    cx.timer.every(TICK_MS, (cx) => this.tick(cx));
  }

  // What the space's checkouts have, in order: { id, pullRequest } for a pull
  // request, { id, name, error } for a checkout that could not be asked about.
  entries(space) {
    return this.bySpace.get(space.id)?.entries ?? [];
  }

  tick(cx) {
    if (!window()?.visible) return;

    for (const space of spaces()) this.refreshIfDue({ space, cx });
  }

  refreshIfDue({ space, cx }) {
    if (!this.bySpace.has(space.id)) this.bySpace.set(space.id, new SpacePullRequests());
    const pullRequests = this.bySpace.get(space.id);
    pullRequests.noteWorking(workingAgents(space));
    const folders = openFolders(space);
    if (!pullRequests.isDue(folders)) return;

    cx.spawn(async (cx) => {
      const hasChanged = await pullRequests.refresh({ folders, machine: space.machine });
      if (hasChanged) cx.notify();
    });
  }
}

// One space's pull requests and what they were asked for.
class SpacePullRequests {
  constructor() {
    this.entries = [];
    this.isRefreshing = false;
    this.foldersKey = null;
    this.lookedAt = 0;
    this.checkoutsKey = null;
    this.askedAt = 0;
    this.working = [];
    this.hasAgentStopped = false;
  }

  // Remembers which agents work, and whether one stopped since GitHub was asked.
  noteWorking(working) {
    if (this.working.some((address) => !working.includes(address))) this.hasAgentStopped = true;
    this.working = working;
  }

  isDue(folders) {
    if (this.isRefreshing) return false;
    return this.foldersKey !== listKey(folders) || isOlderThan(this.lookedAt, CHECKOUTS_MAX_AGE_MS);
  }

  // Looks again, and says whether the entries changed.
  async refresh({ folders, machine }) {
    const before = JSON.stringify(this.entries);
    this.isRefreshing = true;
    this.foldersKey = listKey(folders);
    this.lookedAt = Date.now();

    try {
      const checkouts = await findCheckouts({ folders, machine });
      await this.askIfNeeded({ checkouts, machine });
    } catch (error) {
      this.entries = [{ id: "checkouts", name: "git", error: error.message }];
      // Ask again as soon as the checkouts can be read.
      this.checkoutsKey = null;
    } finally {
      this.isRefreshing = false;
    }
    return JSON.stringify(this.entries) !== before;
  }

  async askIfNeeded({ checkouts, machine }) {
    const checkoutsKey = listKey(checkouts.map(({ root, branch }) => `${root} ${branch}`));
    const isCurrent = this.checkoutsKey === checkoutsKey
      && !this.hasAgentStopped
      && !isOlderThan(this.askedAt, ANSWER_MAX_AGE_MS);
    if (isCurrent) return;

    this.checkoutsKey = checkoutsKey;
    this.askedAt = Date.now();
    this.hasAgentStopped = false;
    const answers = await Promise.all(checkouts.map(({ root }) => askAbout({ root, machine })));
    this.entries = answers.filter((answer) => answer !== null);
  }
}

// The addresses of the space's agents at work.
function workingAgents(space) {
  return agents()
    .filter((agent) => agent.space === space.id && agent.status === "working")
    .map((agent) => agent.address);
}

// The entry for the checkout at `root`, or null when its branch has no pull
// request. A failure becomes an entry, so it neither hides the other
// checkouts nor goes unseen.
async function askAbout({ root, machine }) {
  try {
    const pullRequest = await fetchPullRequest({ root, machine });
    return pullRequest && { id: root, pullRequest };
  } catch (error) {
    return { id: root, name: root.split("/").at(-1), error: error.message };
  }
}

function listKey(items) {
  return items.join("\n");
}

function isOlderThan(time, maxAgeMs) {
  return Date.now() - time >= maxAgeMs;
}
