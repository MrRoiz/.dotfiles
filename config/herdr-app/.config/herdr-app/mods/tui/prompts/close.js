// The confirmation before closing the focused workspace, tab or pane (prefix
// D, X, x), which ends what runs in it: y or Enter closes it, n or Esc keeps
// it.
import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props, theme } from "herdr";
import { cellMetrics, hintLine, DESTRUCTIVE_COLOR } from "../cells.js";
import { keyToken } from "../keys.js";
import { dialogFrame, separator, promptSize } from "../dialog.js";
import { openPart, closeSelf } from "../overlay.js";
import { focusedTarget, targetNoun, closeTarget } from "./targets.js";

const PART = "close";
const CONFIRM_KEYS = new Set(["y", "enter"]);
const CANCEL_KEYS = new Set(["n", "escape"]);
const HINTS = [
  ["y/enter", "close", DESTRUCTIVE_COLOR],
  ["n/esc", "cancel"],
];
// The question, a rule and the hints.
const ROWS = 3;

// Opens the confirmation for the focused one of `kind` ("space", "tab",
// "pane").
export function openCloseConfirmation(kind) {
  const target = focusedTarget(kind);
  if (!target) return;

  openPart({ part: PART, size: promptSize(ROWS), partProps: { target } });
}

export class CloseConfirmation {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.target = props().target;
  }

  handleKey(e, cx) {
    const token = keyToken(e);
    cx.stop_propagation();

    if (CONFIRM_KEYS.has(token)) return this.close();
    if (CANCEL_KEYS.has(token)) closeSelf();
  }

  close() {
    const { kind, id } = this.target;
    closeSelf();
    closeTarget({ kind, id });
  }

  render() {
    const t = theme();
    const { line } = cellMetrics();
    const noun = targetNoun(this.target.kind);
    const question = div()
      .h(line)
      .flex_none()
      .truncate()
      .text_color(t.foreground)
      .child(`close ${noun} "${this.target.label}" and end what runs in it?`);
    const body = v_flex()
      .size_full()
      .child(question)
      .child(separator())
      .child(hintLine(HINTS));

    return v_flex()
      .id("tui-close")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.handleKey(e, cx))
      .size_full()
      .child(dialogFrame({ title: `close ${noun}`, body, color: DESTRUCTIVE_COLOR }));
  }
}
