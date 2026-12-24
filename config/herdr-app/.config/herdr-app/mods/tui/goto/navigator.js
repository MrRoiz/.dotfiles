// herdr's goto (prefix g): every terminal, grouped by space, to jump to.
// ↑↓/j/k move, ←→/h/l jump between spaces, / searches, a/b/w/i/d filter by status,
// Enter goes there; Esc leaves the search, then closes.
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { focused, run, theme } from "herdr";
import { cellMetrics, statusSymbol, highlightRow, hintLine, ACCENT_BAR_PX } from "../cells.js";
import { onClick } from "../clicks.js";
import { keyToken, typeInto, ROW_MOVES } from "../keys.js";
import { programIcon, hasAgentIcon } from "../icons/program-icon.js";
import { dialog, searchLine, separator, RowWindow } from "../dialog.js";
import { closeSelf } from "../overlay.js";
import { terminalGroups } from "./entries.js";

const TITLE = "Go to";
const PLACEHOLDER = "search agents and terminals";
const EMPTY = "No matching agents or terminals";
const BROWSE_HINTS = [
  ["↑↓/j/k", "rows"],
  ["←→/h/l", "space"],
  ["/", "search"],
  ["a/b/w/i/d", "filter"],
  ["enter", "open"],
  ["esc", "close"],
];
const SEARCH_HINTS = [
  ["type", "search"],
  ["↑↓/ctrl+n/p", "move"],
  ["enter", "open"],
  ["esc", "back"],
];
const BRANCH = "├─ ";
const LAST_BRANCH = "└─ ";
const HERE_MARK = "◆ ";
// Nerd Font's git branch glyph (nf-dev-git_branch).
const GIT_BRANCH_ICON = "\ue725";
const PROGRAM_COLUMN_CHARS = 14;
const STATE_COLUMN_CHARS = 9;

// The status each filter key keeps; `a` keeps all.
const FILTERS = { a: null, b: "blocked", w: "working", i: "idle", d: "done" };

const SEARCH_MOVES = { up: -1, "ctrl-p": -1, down: 1, "ctrl-n": 1 };
const SPACE_MOVES = { left: -1, h: -1, right: 1, l: 1 };

export class GotoNavigator {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.query = "";
    this.filter = null;
    this.isSearching = false;
    // The selection follows a pane, so it survives terminals coming and going.
    this.selectedPane = focused()?.pane ?? null;
    this.window = new RowWindow();
  }

  handleKey(e, cx) {
    const token = keyToken(e);
    cx.stop_propagation();

    if (this.isSearching) this.searchKey(token);
    else this.browseKey(token);
    cx.notify();
  }

  browseKey(token) {
    if (token === "escape") return closeSelf();
    if (token === "enter") return this.open();
    if (token === "/") {
      this.isSearching = true;
      return;
    }
    if (token in FILTERS) {
      this.filter = FILTERS[token];
      return;
    }
    if (token in ROW_MOVES) return this.move(ROW_MOVES[token]);
    if (token in SPACE_MOVES) this.moveSpace(SPACE_MOVES[token]);
  }

  searchKey(token) {
    if (token === "escape") {
      this.isSearching = false;
      return;
    }
    if (token === "enter") return this.open();
    if (token in SEARCH_MOVES) return this.move(SEARCH_MOVES[token]);

    const typed = typeInto(this.query, token);
    if (typed !== null) this.query = typed;
  }

  move(step) {
    const entries = allEntries(this.groups());
    if (!entries.length) return;

    const isSelected = (entry) => this.isSelected(entry);
    this.selectedPane = stepThrough({ items: entries, isCurrent: isSelected, step }).pane;
  }

  moveSpace(step) {
    const groups = this.groups();
    if (!groups.length) return;

    const holdsSelection = (group) => group.entries.some((entry) => this.isSelected(entry));
    const group = stepThrough({ items: groups, isCurrent: holdsSelection, step });
    this.selectedPane = group.entries[0].pane;
  }

  open() {
    const entries = allEntries(this.groups());
    const pane = this.selected(entries)?.pane;
    closeSelf();
    if (pane) run("pane.focus", { pane });
  }

  groups() {
    return terminalGroups({ query: this.query, status: this.filter });
  }

  isSelected(entry) {
    return entry.pane === this.selectedPane;
  }

  selected(entries) {
    return entries.find((entry) => this.isSelected(entry)) ?? entries[0] ?? null;
  }

  render() {
    const groups = this.groups();
    const entries = allEntries(groups);
    const current = this.selected(entries);
    const herePane = focused()?.pane;

    // A heading row per space, then a row per terminal in it.
    const rows = groups.flatMap((group) => [
      { group },
      ...group.entries.map((entry, index) => ({
        entry,
        isLast: index === group.entries.length - 1,
        isSelected: entry === current,
        isHere: entry.pane === herePane,
      })),
    ]);
    this.revealSelection(rows);
    const list = this.window.list({
      id: "tui-goto-list",
      rows: this.window.visible(rows).map((row) => this.listRow(row)),
      emptyText: EMPTY,
    });

    const body = v_flex()
      .size_full()
      .child(this.searchLine(entries.length))
      .child(separator())
      .child(list)
      .when(Boolean(current), (el) => el.child(separator()).children(selectionFooter(current)))
      .child(hintLine(this.isSearching ? SEARCH_HINTS : BROWSE_HINTS));

    return dialog({
      id: "tui-goto",
      view: this,
      title: TITLE,
      body,
    });
  }

  // Keeps the selected row in view, and its space's heading when it is the first.
  revealSelection(rows) {
    const at = rows.findIndex((row) => row.isSelected);
    if (at < 0) return;

    const isFirstInSpace = Boolean(rows[at - 1]?.group);
    this.window.reveal({ first: isFirstInSpace ? at - 1 : at, last: at });
  }

  // While searching it shows only what was typed; otherwise the search, the
  // active filter or the placeholder. The count sits on the right.
  searchLine(count) {
    const hasQuery = this.query !== "";
    const browseText = hasQuery ? this.query : this.filter ?? PLACEHOLDER;
    const noun = count === 1 ? "terminal" : "terminals";

    return searchLine({
      text: this.isSearching ? this.query : browseText,
      isPlaceholder: !this.isSearching && !hasQuery && this.filter === null,
      isEditing: this.isSearching,
      trailing: `${count} ${noun}`,
    });
  }

  listRow(row) {
    return row.group ? groupRow(row.group) : this.entryRow(row);
  }

  entryRow({ entry, isLast, isSelected, isHere }) {
    const t = theme();
    const { line, charWidth } = cellMetrics();

    const branch = div().flex_none().text_color(t.dim).child(isLast ? LAST_BRANCH : BRANCH);
    const label = div().flex_1().min_w(0).truncate().child(` ${entry.label}`);
    const tab = div().flex_none().px(charWidth).text_color(t.dim).child(entry.tabLabel);
    const program = div().w(PROGRAM_COLUMN_CHARS * charWidth).flex_none().truncate().child(entry.programName);
    const state = div().w(STATE_COLUMN_CHARS * charWidth).flex_none().truncate().text_color(t.muted).child(entry.state);
    // An agent's harness icon: Claude Code's mascot acts out its status.
    const hasIcon = hasAgentIcon(entry.program);
    const icon = () => div()
      .flex_none()
      .pl(charWidth)
      .child(programIcon({ program: entry.program, status: entry.status, key: entry.pane }));
    const id = `tui-goto-${entry.pane}`;
    const row = h_flex()
      .id(id)
      .h(line)
      .flex_none()
      .items_center()
      .text_color(t.foreground)
      .when(isSelected, (el) => el.font_bold());

    const openEntry = (_e, cx) => {
      this.selectedPane = entry.pane;
      this.open();
      cx.notify();
    };

    return onClick(highlightRow(row, isSelected), { id, handler: openEntry })
      .child(branch)
      .when(isHere, (el) => el.child(div().flex_none().child(HERE_MARK)))
      .child(statusSymbol(entry.status))
      .when(hasIcon, (el) => el.child(icon()))
      .child(label)
      .child(tab)
      .child(program)
      .child(state);
  }
}

// A space's heading: its name, and its git branch on the right.
function groupRow({ space }) {
  const t = theme();
  const { line } = cellMetrics();
  const name = div().flex_1().min_w(0).truncate().font_bold().text_color(t.foreground).child(space.name);
  const branch = div().flex_none().text_color(t.muted).child(`${GIT_BRANCH_ICON} ${space.branch}`);

  return h_flex()
    .h(line)
    .flex_none()
    .pl(ACCENT_BAR_PX)
    .items_center()
    .child(name)
    .when(Boolean(space.branch), (el) => el.child(branch));
}

// Every terminal in the groups, in order.
function allEntries(groups) {
  return groups.flatMap((group) => group.entries);
}

// The item `step` places from the current one (the first when none is),
// held at the list's ends.
function stepThrough({ items, isCurrent, step }) {
  const at = Math.max(0, items.findIndex(isCurrent));
  const next = Math.min(items.length - 1, Math.max(0, at + step));
  return items[next];
}

// Where the selected terminal is (space / tab / address) and its folder.
function selectionFooter(entry) {
  const t = theme();
  const { line } = cellMetrics();
  const path = `${entry.space.name} / ${entry.tabLabel} / ${entry.terminal}`;

  return [
    div().h(line).truncate().text_color(t.foreground).child(path),
    div().h(line).truncate().text_color(t.dim).child(entry.cwd ?? ""),
  ];
}
