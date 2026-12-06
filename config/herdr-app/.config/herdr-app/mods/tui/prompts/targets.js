// What the rename and close prompts act on: the focused workspace, tab or
// pane, how the TUI names it, and the commands that rename and close it.
import { focused, panes, run, spaces } from "herdr";

// Per kind: its noun, what typing no name does, how to find the
// focused one and read its names, and its commands. `typed` is the name
// someone gave it (empty when nobody did); `label` is how prompts show it;
// `isLastInSpace` says closing it closes its workspace too.
const TARGETS = {
  space: {
    noun: "workspace",
    emptyNameHint: "leave empty to name it after its folder",
    find: (where) => focusedSpace(where),
    id: (space) => space.id,
    typed: (space) => (space.named ? space.name : ""),
    label: (space) => space.name,
    isLastInSpace: () => false,
    rename: ({ id, name }) => run("space.rename", { id, name }),
    // The app asks first unless told it already did.
    close: (id) => run("space.close", { id, confirmed: true }),
  },
  tab: {
    noun: "tab",
    emptyNameHint: "leave empty to show its number",
    find: (where) => focusedSpace(where)?.tabs.find((tab) => tab.id === where.tab),
    id: (tab) => tab.id,
    typed: (tab) => (tab.named ? tab.name : ""),
    label: (tab) => (tab.named ? `${tab.index}:${tab.name}` : `tab ${tab.index}`),
    isLastInSpace: (_tab, space) => space.tabs.length === 1,
    rename: ({ id, name }) => run("tab.rename", { id, name }),
    close: (id) => run("tab.close", { id, confirmed: true }),
  },
  pane: {
    noun: "pane",
    emptyNameHint: "leave empty to remove its name",
    find: (where) => panes().find((pane) => pane.pane === where.pane),
    id: (pane) => pane.pane,
    typed: (pane) => pane.name ?? "",
    // Its title is the terminal's id ("t2c") until the program sets one, so
    // an unnamed pane goes by its program ("zsh"), as the tab bar shows it.
    label: (pane) => pane.name ?? pane.program.name,
    isLastInSpace: (_pane, space) => space.tabs.length === 1 && space.tabs[0].panes === 1,
    rename: ({ id, name }) => run("pane.rename", { pane: id, name }),
    close: (id) => run("pane.close", { pane: id }),
  },
};

// The focused one of `kind` as the prompts need it ({kind, id, typed,
// label, isLastInSpace}), or null when nothing of that kind is focused.
export function focusedTarget(kind) {
  const where = focused();
  if (!where) return null;

  const target = TARGETS[kind];
  const item = target.find(where);
  if (!item) return null;

  return {
    kind,
    id: target.id(item),
    typed: target.typed(item),
    label: target.label(item),
    isLastInSpace: target.isLastInSpace(item, focusedSpace(where)),
  };
}

export function targetNoun(kind) {
  return TARGETS[kind].noun;
}

// What renaming to no name does, for the rename prompt's placeholder.
export function emptyNameHint(kind) {
  return TARGETS[kind].emptyNameHint;
}

export function renameTarget({ kind, id, name }) {
  TARGETS[kind].rename({ id, name });
}

export function closeTarget({ kind, id }) {
  TARGETS[kind].close(id);
}

function focusedSpace(where) {
  return spaces().find((space) => space.id === where.space);
}
