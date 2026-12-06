// The terminals goto lists, grouped by space, each with what runs there.
import { spaces, panes } from "herdr";
import { stripTitle } from "../titles.js";

// What a row says when its pane has no program or status to show.
const NO_PROGRAM = "terminal";
const NO_STATUS = "shell";

// Spaces with their terminals that keep `status` (null keeps all) and whose
// text contains `query`; spaces left empty drop out.
export function terminalGroups({ query, status }) {
  const needle = query.toLowerCase();
  const allSpaces = spaces();
  const placeByTab = new Map(allSpaces.flatMap((space) => space.tabs.map((tab) => [tab.id, { tab, space }])));
  const entriesBySpace = new Map(allSpaces.map((space) => [space.id, []]));

  for (const pane of panes()) {
    const place = placeByTab.get(pane.tab);
    const isListed = Boolean(pane.terminal && place);
    if (!isListed) continue;

    const entry = terminalEntry({ pane, ...place });
    const hasStatus = status === null || entry.status === status;
    const isKept = hasStatus && entry.searchText.includes(needle);
    if (isKept) entriesBySpace.get(place.space.id).push(entry);
  }

  return allSpaces
    .map((space) => ({ space, entries: entriesBySpace.get(space.id) }))
    .filter((group) => group.entries.length);
}

// One terminal as goto lists it: what runs there (the name someone gave the
// pane, else the title its program set), its tab, the program (its name, and
// the program itself for its icon) and its state.
function terminalEntry({ pane, tab, space }) {
  const programName = pane.program?.name ?? NO_PROGRAM;
  const label = pane.name ?? (stripTitle(pane.title) || programName);
  const tabLabel = tab.named ? `${tab.index}:${tab.name}` : `tab ${tab.index}`;
  const state = pane.status ?? NO_STATUS;
  const searchText = [space.name, label, tabLabel, programName, state, pane.cwd]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return {
    pane: pane.pane,
    terminal: pane.terminal,
    status: pane.status,
    cwd: pane.cwd,
    space,
    label,
    tabLabel,
    program: pane.program,
    programName,
    state,
    searchText,
  };
}
