// The confirmation before closing the focused workspace, tab or pane (prefix
// D, X, x), which ends what runs in it: y or Enter closes it, n or Esc keeps
// it. Closing a workspace's last tab or pane closes the workspace, so that
// asks about the workspace instead, once, rather than in the app's dialog.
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
// The question takes two lines when it says why the workspace closes.
const ROWS_WITH_CAUSE = ROWS + 1;

// Opens the confirmation for the focused one of `kind` ("space", "tab",
// "pane").
export function openCloseConfirmation(kind) {
  const target = focusedTarget(kind);
  if (!target) return;

  if (target.isLastInSpace) {
    const space = focusedTarget("space");
    openPart({ part: PART, size: promptSize(ROWS_WITH_CAUSE), partProps: { target: space, cause: target } });
    return;
  }

  openPart({ part: PART, size: promptSize(ROWS), partProps: { target } });
}

export class CloseConfirmation {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.target = props().target;
    // The last tab or pane whose close closes the workspace, or null.
    this.cause = props().cause ?? null;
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
    const noun = targetNoun(this.target.kind);
    const body = v_flex()
      .size_full()
      .children(this.questionLines(noun).map(questionLine))
      .child(separator())
      .child(hintLine(HINTS));

    return v_flex()
      .id("tui-close")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.handleKey(e, cx))
      .size_full()
      .child(dialogFrame({ title: `close ${noun}`, body, color: DESTRUCTIVE_COLOR }));
  }

  questionLines(noun) {
    const { target, cause } = this;
    if (!cause) return [`close ${noun} "${target.label}" and end what runs in it?`];

    return [
      `${targetNoun(cause.kind)} "${cause.label}" is the last in ${noun} "${target.label}":`,
      `close the ${noun} and end what runs in it?`,
    ];
  }
}

function questionLine(text) {
  const t = theme();
  const { line } = cellMetrics();

  return div()
    .h(line)
    .flex_none()
    .truncate()
    .text_color(t.foreground)
    .child(text);
}
