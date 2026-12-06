// Pattern: State — the prefix overlay's mode (shared "tui.mode") picks the
// method that handles the next key: prefix runs one action and closes,
// resize and copy keep handling keys until Esc.
// Extend: add a mode method, register it in `this.handlers`, give its start
// in MODE_ENTRIES if it needs one, and add a row with `mode` to PREFIX_ACTIONS.
//
// The prefix key (keys.json: "mod.open:tui") opens this invisible overlay; it
// takes the keyboard and runs herdr's default [keys]. The mode is shared
// state, so the tab bar can show it as the TUI does.
import { div } from "gpui-kit";
import { run, shared, setShared } from "herdr";
import { keyToken, DIRECTION_KEYS } from "../keys.js";
import { closeSelf } from "../overlay.js";
import { findPrefixAction } from "./actions.js";

const MODE_KEY = "tui.mode";
const MODE_EXIT_KEYS = new Set(["escape", "q"]);
const RESIZE_EXIT_KEYS = new Set([...MODE_EXIT_KEYS, "enter"]);
const COPY_KEYS = new Set(["y", "enter"]);

// Copy mode moves the selection's free end like vi: by cell, page, line end,
// or to the top and bottom of the history.
const COPY_MOVES = {
  ...DIRECTION_KEYS,
  pageup: "page_up", pagedown: "page_down",
  "0": "line_start", "$": "line_end",
  g: "home", G: "end",
};

// What entering a mode does besides showing it: copy starts a selection.
const MODE_ENTRIES = {
  copy: () => run("terminal.select"),
};

export class PrefixMode {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.handlers = {
      prefix: (token) => this.runAction(token),
      resize: (token) => this.resize(token),
      copy: (token) => this.copy(token),
    };
    setMode("prefix");
  }

  handleKey(e, cx) {
    const token = keyToken(e);
    cx.stop_propagation();

    const handle = this.handlers[currentMode()] ?? this.handlers.prefix;
    handle(token);
  }

  runAction(token) {
    const action = findPrefixAction(token);
    if (action?.mode) {
      MODE_ENTRIES[action.mode]?.();
      setMode(action.mode);
      return;
    }

    closeSelf();
    action?.act(token);
  }

  resize(token) {
    if (RESIZE_EXIT_KEYS.has(token)) return closeSelf();

    const direction = DIRECTION_KEYS[token];
    if (direction) run("pane.resize", { direction });
  }

  copy(token) {
    if (COPY_KEYS.has(token)) {
      run("terminal.copy");
      run("terminal.clear_selection");
      return closeSelf();
    }
    if (MODE_EXIT_KEYS.has(token)) {
      run("terminal.clear_selection");
      return closeSelf();
    }

    const direction = COPY_MOVES[token];
    if (direction) run("terminal.adjust_selection", { direction });
  }

  // The overlay is gone, however it closed (a key, Esc, a click beside it).
  onClosed() {
    setMode(null);
  }

  // Draws nothing: it only holds the keyboard. The tab bar shows the mode.
  render() {
    return div()
      .id("tui-prefix")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.handleKey(e, cx))
      .size_full();
  }
}

// "prefix", "resize", "copy" or null, for the tab bar's mode indicator.
export function currentMode() {
  return shared(MODE_KEY) ?? null;
}

function setMode(mode) {
  setShared(MODE_KEY, mode);
}
