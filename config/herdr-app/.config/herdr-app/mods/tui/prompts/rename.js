// herdr's rename prompt (prefix W, T, P): the focused workspace, tab or
// pane's name, typed over; Enter renames it, Esc cancels. An empty name gives
// back the default (its folder, its number, no name).
import { v_flex } from "gpui-base";
import { props } from "herdr";
import { hintLine } from "../cells.js";
import { keyToken, typeInto } from "../keys.js";
import { dialogFrame, inputLine, separator, promptSize } from "../dialog.js";
import { openPart, closeSelf } from "../overlay.js";
import { focusedTarget, targetNoun, emptyNameHint, renameTarget } from "./targets.js";

const PART = "rename";
const HINTS = [
  ["enter", "rename"],
  ["esc", "cancel"],
];
// The input, a rule and the hints.
const ROWS = 3;

// Opens the prompt for the focused one of `kind` ("space", "tab", "pane").
export function openRenamePrompt(kind) {
  const target = focusedTarget(kind);
  if (!target) return;

  openPart({ part: PART, size: promptSize(ROWS), partProps: { target } });
}

export class RenamePrompt {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.target = props().target;
    this.name = this.target.typed;
  }

  handleKey(e, cx) {
    const token = keyToken(e);
    cx.stop_propagation();

    if (token === "escape") return closeSelf();
    if (token === "enter") return this.rename();

    const typed = typeInto(this.name, token);
    if (typed === null) return;
    this.name = typed;
    cx.notify();
  }

  rename() {
    const { kind, id } = this.target;
    closeSelf();
    renameTarget({ kind, id, name: this.name.trim() });
  }

  render() {
    const kind = this.target.kind;
    const input = inputLine({ text: this.name, placeholder: emptyNameHint(kind) });
    const body = v_flex()
      .size_full()
      .child(input)
      .child(separator())
      .child(hintLine(HINTS));

    return v_flex()
      .id("tui-rename")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.handleKey(e, cx))
      .size_full()
      .child(dialogFrame({ title: `rename ${targetNoun(kind)}`, body }));
  }
}
