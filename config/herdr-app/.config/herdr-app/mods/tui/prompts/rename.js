// herdr's rename prompt (prefix W, T, P): the focused workspace, tab or
// pane's name, typed over; Enter renames it, Esc cancels. An empty name gives
// back the default (its folder, what it runs, no name). The new-tab prompt
// (prefix c) is the same prompt: Enter opens a tab with the name, Esc opens none.
import { v_flex } from "gpui-base";
import { props, run } from "herdr";
import { hintLine } from "../cells.js";
import { keyToken, typeInto } from "../keys.js";
import { dialogFrame, inputLine, separator, promptSize } from "../dialog.js";
import { openPart, closeSelf } from "../overlay.js";
import { focusedTarget, targetNoun, emptyNameHint, renameTarget } from "./targets.js";

const PART = "rename";
// The input, a rule and the hints.
const ROWS = 3;

// Per purpose: the prompt's title, Enter's hint and what Enter does with the
// typed name.
const PURPOSES = {
  rename: {
    title: (target) => `rename ${targetNoun(target.kind)}`,
    enterHint: "rename",
    submit: ({ target, name }) => renameTarget({ kind: target.kind, id: target.id, name }),
  },
  newTab: {
    title: () => "name new tab",
    enterHint: "open",
    // The tab is opened here, not before the prompt: right after tab.new the
    // app still reports the old tab as focused, so it could not be named.
    submit: ({ name }) => run("tab.new", name ? { name } : {}),
  },
};

// Opens the prompt for the focused one of `kind` ("space", "tab", "pane").
export function openRenamePrompt(kind) {
  const target = focusedTarget(kind);
  if (!target) return;

  openPart({ part: PART, size: promptSize(ROWS), partProps: { target, purpose: "rename" } });
}

// Opens the prompt that names a tab before opening it.
export function openNewTabPrompt() {
  const target = { kind: "tab", typed: "" };
  openPart({ part: PART, size: promptSize(ROWS), partProps: { target, purpose: "newTab" } });
}

export class RenamePrompt {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.target = props().target;
    this.purpose = PURPOSES[props().purpose];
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
    closeSelf();
    this.purpose.submit({ target: this.target, name: this.name.trim() });
  }

  render() {
    const kind = this.target.kind;
    const input = inputLine({ text: this.name, placeholder: emptyNameHint(kind) });
    const body = v_flex()
      .size_full()
      .child(input)
      .child(separator())
      .child(hintLine([
        ["enter", this.purpose.enterHint],
        ["esc", "cancel"],
      ]));

    return v_flex()
      .id("tui-rename")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.handleKey(e, cx))
      .size_full()
      .child(dialogFrame({ title: this.purpose.title(this.target), body }));
  }
}
