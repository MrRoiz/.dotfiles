// Pattern: Command (a table of function values) — every key the prefix takes is one row of
// PREFIX_ACTIONS: the key (or a `matches` test), where the keybinds sheet
// lists it, and what it does (`act`) or the mode it starts (`mode`).
// Extend: add a row; the prefix overlay and the keybinds sheet both read it.
import { run, keys, agents, panes, focused } from "herdr";
import { keyLabel, DIRECTION_KEYS } from "../keys.js";
import { openPart, openWorktreeDialog, TUI_MOD } from "../overlay.js";
import { openRenamePrompt, openNewTabPrompt } from "../prompts/rename.js";
import { openCloseConfirmation } from "../prompts/close.js";
import { openSearch } from "../search/search.js";

const PREFIX_ACTION = `mod.open:${TUI_MOD}`;
// History edit_scrollback hands the editor, as herdr's scrollback limit allows.
const SCROLLBACK_LINES = 100000;
const EDIT_SCROLLBACK_SCRIPT = 'file=$(mktemp --suffix=.txt) && hc read "$1" --lines "$2" > "$file" && "${EDITOR:-nvim}" "$file"; rm -f "$file"';
const NEXT = 1;
const PREVIOUS = -1;

// The keys that focus the pane beside the focused one, as herdr's
// focus_pane_* defaults do (the up and down arrows switch workspace instead).
const PANE_FOCUS_KEYS = Object.fromEntries(
  ["h", "j", "k", "l", "left", "right"].map((key) => [key, DIRECTION_KEYS[key]]),
);

// The keybinds sheet's sections, in its order.
export const PREFIX_SECTIONS = {
  global: "global",
  spaces: "workspaces / tabs",
  panes: "panes",
};

// herdr's default [keys], in the order and wording of its keybinds list. A
// row's key is what the key types (shift-n types "N"), or its name for keys
// that type nothing; `shown` overrides how the sheet writes it after
// "prefix+"; `isDestructive` marks one that ends terminals, which the sheet
// draws in red. A row without a section is not listed.
export const PREFIX_ACTIONS = [
  { matches: (token) => token === prefixKey(), label: "send prefix", act: (token) => run("terminal.send_key", { keys: token }) },
  { section: PREFIX_SECTIONS.global, key: "?", label: "keybinds", act: () => openPart({ part: "keybinds" }) },
  { section: PREFIX_SECTIONS.global, key: "s", label: "settings", act: () => run("app.settings") },
  { section: PREFIX_SECTIONS.global, key: "q", label: "detach", act: () => run("window.close") },
  { section: PREFIX_SECTIONS.global, key: "R", label: "reload config", act: () => run("app.restart") },
  { section: PREFIX_SECTIONS.global, key: "o", label: "open notification target", act: () => focusAttention() },
  { section: PREFIX_SECTIONS.spaces, key: "w", label: "workspace navigation", act: () => run("mod.open", { name: "picker" }) },
  { section: PREFIX_SECTIONS.spaces, key: "g", label: "session navigator", act: () => openPart({ part: "goto" }) },
  { section: PREFIX_SECTIONS.spaces, key: "N", label: "new workspace", act: () => run("space.new") },
  { section: PREFIX_SECTIONS.spaces, key: "G", label: "new worktree", act: () => openWorktreeDialog() },
  { section: PREFIX_SECTIONS.spaces, key: "W", label: "rename workspace", act: () => openRenamePrompt("space") },
  { section: PREFIX_SECTIONS.spaces, key: "D", label: "close workspace", isDestructive: true, act: () => openCloseConfirmation("space") },
  { section: PREFIX_SECTIONS.spaces, key: "up", label: "previous workspace", act: () => run("space.prev") },
  { section: PREFIX_SECTIONS.spaces, key: "down", label: "next workspace", act: () => run("space.next") },
  { section: PREFIX_SECTIONS.spaces, key: "c", label: "new tab", act: () => openNewTabPrompt() },
  { section: PREFIX_SECTIONS.spaces, key: "T", label: "rename tab", act: () => openRenamePrompt("tab") },
  { section: PREFIX_SECTIONS.spaces, key: "p", label: "previous tab", act: () => run("tab.prev") },
  { section: PREFIX_SECTIONS.spaces, key: "n", label: "next tab", act: () => run("tab.next") },
  { section: PREFIX_SECTIONS.spaces, matches: (token) => /^[1-9]$/.test(token), shown: "1..9", label: "switch tab 1-9", act: (token) => run("tab.select", { index: Number(token) }) },
  { section: PREFIX_SECTIONS.spaces, key: "X", label: "close tab", isDestructive: true, act: () => openCloseConfirmation("tab") },
  { section: PREFIX_SECTIONS.panes, key: "v", label: "split vertical", act: () => run("pane.split", { direction: "right" }) },
  { section: PREFIX_SECTIONS.panes, key: "-", label: "split horizontal", act: () => run("pane.split", { direction: "down" }) },
  { section: PREFIX_SECTIONS.panes, key: "x", label: "close pane", isDestructive: true, act: () => openCloseConfirmation("pane") },
  { section: PREFIX_SECTIONS.panes, key: "P", label: "rename pane", act: () => openRenamePrompt("pane") },
  { section: PREFIX_SECTIONS.panes, key: "e", label: "edit scrollback", act: () => editScrollback() },
  { section: PREFIX_SECTIONS.panes, key: "/", label: "search", act: () => openSearch() },
  { section: PREFIX_SECTIONS.panes, key: "[", label: "copy mode", mode: "copy" },
  { section: PREFIX_SECTIONS.panes, key: "z", label: "zoom pane", act: () => run("pane.zoom") },
  { section: PREFIX_SECTIONS.panes, key: "r", label: "resize mode", mode: "resize" },
  { section: PREFIX_SECTIONS.panes, key: "b", label: "toggle sidebar", act: () => run("layout.toggle", { id: "sidebar" }) },
  { section: PREFIX_SECTIONS.panes, matches: (token) => token in PANE_FOCUS_KEYS, shown: "h / j / k / l", label: "focus pane", act: (token) => run("pane.go", { direction: PANE_FOCUS_KEYS[token] }) },
  { section: PREFIX_SECTIONS.panes, key: "tab", label: "cycle pane next", act: () => cyclePane(NEXT) },
  { section: PREFIX_SECTIONS.panes, key: "shift-tab", label: "cycle pane previous", act: () => cyclePane(PREVIOUS) },
];

// The prefix key as keys.json binds it, e.g. "ctrl-b".
export function prefixKey() {
  return keys().find((binding) => binding.action === PREFIX_ACTION)?.keys ?? null;
}

// The row a key after the prefix runs, or undefined for an unbound key.
export function findPrefixAction(token) {
  return PREFIX_ACTIONS.find((action) => action.key === token || action.matches?.(token));
}

// How the keybinds sheet writes a row's key after "prefix+".
export function shownKey(action) {
  return action.shown ?? keyLabel(action.key);
}

// herdr's open_notification_target: the agent that needs you, else one that finished.
function focusAttention() {
  const all = agents();
  const target = all.find((agent) => agent.status === "blocked") ?? all.find((agent) => agent.status === "done");
  if (target) run("agent.focus", { terminal: target.address });
}

function cyclePane(step) {
  const tab = focused()?.tab;
  const inTab = panes().filter((pane) => pane.tab === tab);
  const hasOtherPanes = inTab.length > 1;
  if (!hasOtherPanes) return;

  const current = inTab.findIndex((pane) => pane.focused);
  const next = inTab[(current + step + inTab.length) % inTab.length];
  run("pane.focus", { pane: next.pane });
}

// herdr's edit_scrollback: the focused terminal's screen and history in
// $EDITOR, in a tab of its own that closes with the editor.
function editScrollback() {
  const terminal = focused()?.terminal;
  if (!terminal) return;

  const argv = ["sh", "-c", EDIT_SCROLLBACK_SCRIPT, "sh", terminal, String(SCROLLBACK_LINES)];
  run("tab.new", { name: "scrollback", argv });
}
