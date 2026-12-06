// Pattern: Factory (handler dict) — one mod draws every part of the TUI
// layout; each layout block picks its part with `props.part`. Opened with no
// part (the prefix key's `mod.open:tui`), it is the prefix-mode overlay.
// Extend: add a part module and its entry in PARTS (drawn from live data
// alone) or OVERLAY_VIEWS (keeps state: keyboard focus, a selection); set
// `hasIcons` when it shows program icons, whose mascot moves frame by frame.
import { View, div } from "gpui-kit";
import { props, theme } from "herdr";
import { cellMetrics } from "./cells.js";
import { spacesList, agentsList } from "./sidebar.js";
import { tabBar } from "./tabs.js";
import { startSpriteClock } from "./icons/program-icon.js";
import { PrefixMode } from "./prefix/mode.js";
import { KeybindsSheet } from "./prefix/keybinds.js";
import { GotoNavigator } from "./goto/navigator.js";
import { RenamePrompt } from "./prompts/rename.js";
import { CloseConfirmation } from "./prompts/close.js";
import { TerminalSearch } from "./search/search.js";

const PREFIX_PART = "prefix";

const PARTS = {
  spaces: { draw: spacesList, hasIcons: false },
  agents: { draw: agentsList, hasIcons: true },
  tabs: { draw: tabBar, hasIcons: true },
};

const OVERLAY_VIEWS = {
  [PREFIX_PART]: { create: (cx) => new PrefixMode(cx), hasIcons: false },
  goto: { create: (cx) => new GotoNavigator(cx), hasIcons: true },
  keybinds: { create: (cx) => new KeybindsSheet(cx), hasIcons: false },
  rename: { create: (cx) => new RenamePrompt(cx), hasIcons: false },
  close: { create: (cx) => new CloseConfirmation(cx), hasIcons: false },
  search: { create: (cx) => new TerminalSearch(cx), hasIcons: false },
};

export default class Tui extends View {
  init(_given, cx) {
    this.part = props()?.part ?? PREFIX_PART;
    const overlay = OVERLAY_VIEWS[this.part];
    this.overlayView = overlay?.create(cx);

    const hasIcons = (overlay ?? PARTS[this.part])?.hasIcons ?? false;
    if (hasIcons) startSpriteClock(cx);
  }

  async close() {
    this.overlayView?.onClosed?.();
  }

  render() {
    const { font, size } = cellMetrics();

    return div()
      .size_full()
      .font_family(font)
      .text_size(size)
      .bg(theme().background)
      .child(this.overlayView?.render() ?? drawPart(this.part));
  }
}

function drawPart(part) {
  const entry = PARTS[part];
  if (!entry) throw new Error(`tui: no part named "${part}" (layout props.part)`);
  return entry.draw();
}
