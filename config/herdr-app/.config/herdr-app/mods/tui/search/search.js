// Search in the focused terminal (prefix /): a box in the window's top-right
// corner. Typing finds every match in the screen and history and selects the
// newest, scrolling to it; Enter or ↑ goes to an older one, Shift-Enter or ↓
// to a newer one. Esc closes it, clears the selection and goes back to the
// live screen. It reads the terminal once, when it opens.
import { v_flex } from "gpui-base";
import { focused, props, run } from "herdr";
import { hintLine } from "../cells.js";
import { keyToken, typeInto } from "../keys.js";
import { dialogFrame, searchLine, separator, promptSize } from "../dialog.js";
import { openCornerPart, closeSelf } from "../overlay.js";
import { readRowTexts, findMatches, matchCells } from "./matches.js";

const PART = "search";
const TITLE = "search";
const PLACEHOLDER = "type to search the screen and history";
const NO_MATCHES = "no matches";
const READING = "reading…";
const HINTS = [
  ["enter/↑", "older"],
  ["shift+enter/↓", "newer"],
  ["esc", "close"],
];
// Older matches are higher up, earlier in the list.
const MOVES = { enter: -1, up: -1, "shift-enter": 1, down: 1 };
// The search line, a rule and the hints.
const ROWS = 3;

// Opens the search for the focused terminal.
export function openSearch() {
  const terminal = focused()?.terminal;
  if (!terminal) return;

  openCornerPart({ part: PART, size: promptSize(ROWS), partProps: { terminal } });
}

export class TerminalSearch {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.terminal = props().terminal;
    this.query = "";
    // The terminal's rows as text, null until read.
    this.texts = null;
    this.matches = [];
    this.current = -1;
    cx.spawn((cx) => this.read(cx));
  }

  // Reads the terminal, then searches what was typed meanwhile.
  async read(cx) {
    this.texts = await readRowTexts({ terminal: this.terminal, cx }) ?? [];
    this.search(this.query);
    cx.notify();
  }

  handleKey(e, cx) {
    const token = keyToken(e);
    cx.stop_propagation();

    if (token === "escape") return this.close();
    if (token in MOVES) {
      this.step(MOVES[token]);
      cx.notify();
      return;
    }

    const typed = typeInto(this.query, token);
    if (typed === null) return;
    this.search(typed);
    cx.notify();
  }

  // Finds the query and selects the newest match, once the terminal is read.
  search(query) {
    this.query = query;
    if (this.texts === null) return;

    this.matches = findMatches(this.texts, query);
    this.current = this.matches.length - 1;
    this.selectCurrent();
  }

  // Moves `by` matches, wrapping around at either end.
  step(by) {
    const count = this.matches.length;
    if (!count) return;

    this.current = (this.current + by + count) % count;
    this.selectCurrent();
  }

  // Selects the current match, which scrolls the terminal to it.
  selectCurrent() {
    const terminal = this.terminal;
    const match = this.matches[this.current];
    if (!match) return run("terminal.clear_selection", { terminal });

    const { at, to } = matchCells({ terminal, match });
    run("terminal.select", { terminal, at, to });
  }

  close() {
    const terminal = this.terminal;
    closeSelf();
    run("terminal.clear_selection", { terminal });
    run("terminal.scroll", { terminal, to: "bottom" });
  }

  render() {
    const hasQuery = this.query !== "";
    const search = searchLine({
      text: hasQuery ? this.query : PLACEHOLDER,
      isPlaceholder: !hasQuery,
      isEditing: true,
      trailing: hasQuery ? this.position() : "",
    });
    const body = v_flex()
      .size_full()
      .child(search)
      .child(separator())
      .child(hintLine(HINTS));

    return v_flex()
      .id("tui-search")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.handleKey(e, cx))
      .size_full()
      .child(dialogFrame({ title: TITLE, body }));
  }

  // "3/12", counted from the oldest match, that nothing matched, or that the
  // terminal is still being read.
  position() {
    if (this.texts === null) return READING;

    const count = this.matches.length;
    if (!count) return NO_MATCHES;
    return `${this.current + 1}/${count}`;
  }
}
