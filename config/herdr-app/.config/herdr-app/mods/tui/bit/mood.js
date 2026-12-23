// What Bit makes of all the agents: the most urgent state wins, and the rest
// are only counted. An agent that needs you comes first, then one that
// finished while you weren't looking, then work under way.
import { agents } from "herdr";
import { shortSpaceName } from "../titles.js";

// How long an agent waits for you before Bit presses its face to the glass.
const IGNORED_AFTER_MS = 3 * 60_000;
// How long Bit celebrates before it goes back to the agents still working.
const CELEBRATION_MS = 5000;
// How many agents at work make Bit hurry, and then scramble.
const HURRYING_COUNT = 3;
const SCRAMBLING_COUNT = 5;

// The words for each status, in the order they are counted.
const STATUS_WORDS = {
  blocked: "waiting",
  working: "working",
  done: "finished",
  idle: "idle",
};

// { pose, status, name, text, rest, waiting }: the pose from poses.js, the
// status it stands for, the space it is about (or null) and what to say of it,
// the count of the other agents, and the agents a click goes through.
export function currentMood() {
  const all = agents();
  const withStatus = (status) => all.filter((agent) => agent.status === status);
  const blocked = withStatus("blocked").sort((a, b) => stateAgeMs(b) - stateAgeMs(a));
  const done = withStatus("done").sort((a, b) => stateAgeMs(a) - stateAgeMs(b));
  const workingCount = withStatus("working").length;

  if (blocked.length) {
    const isIgnored = stateAgeMs(blocked[0]) >= IGNORED_AFTER_MS;
    return aboutAgents({
      all,
      waiting: blocked,
      pose: isIgnored ? "pressing" : "jumping",
      verb: "needs you",
    });
  }

  if (done.length) {
    const isCelebrating = !workingCount || stateAgeMs(done[0]) < CELEBRATION_MS;
    return aboutAgents({
      all,
      waiting: done,
      pose: isCelebrating ? "hopping" : workingPose(workingCount),
      verb: "finished",
    });
  }

  if (workingCount) {
    return {
      pose: workingPose(workingCount),
      status: "working",
      name: null,
      text: `${workingCount} working`,
      rest: countOthers(all, "working"),
      waiting: [],
    };
  }

  return {
    pose: "dozing",
    status: "idle",
    name: null,
    text: "all quiet",
    rest: countOthers(all, null) || "no agents",
    waiting: [],
  };
}

// Bit works harder the more agents do.
function workingPose(workingCount) {
  if (workingCount >= SCRAMBLING_COUNT) return "scrambling";
  if (workingCount >= HURRYING_COUNT) return "hurrying";
  return "typing";
}

// The agent a click shows: the first one waiting, or the one after it when you
// are already there.
export function nextWaiting(waiting) {
  const focusedIndex = waiting.findIndex((agent) => agent.focused);
  return waiting[(focusedIndex + 1) % waiting.length];
}

// The mood about the agents in `waiting`, all in one state: it names the
// first one's space and counts the others.
function aboutAgents({ all, waiting, pose, verb }) {
  const [first, ...others] = waiting;
  return {
    pose,
    status: first.status,
    name: shortSpaceName(first.space_name),
    text: others.length ? `${verb} +${others.length}` : verb,
    rest: countOthers(all, first.status),
    waiting,
  };
}

// "2 working · 1 idle": the agents in any state but `status`.
function countOthers(all, status) {
  return Object.entries(STATUS_WORDS)
    .filter(([other]) => other !== status)
    .map(([other, word]) => ({ word, count: all.filter((agent) => agent.status === other).length }))
    .filter(({ count }) => count > 0)
    .map(({ word, count }) => `${count} ${word}`)
    .join(" · ");
}

// How long the agent has been in its state; no time when that is unknown.
function stateAgeMs({ since }) {
  return since === null ? 0 : Date.now() - since;
}
