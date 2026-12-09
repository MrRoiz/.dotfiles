// The keyboard mode `F` enters: keys move through the files pane. Keys it
// doesn't know pass through, so `-`, `s` and the rest keep working (`-` acts
// on the row under the cursor, see `index.tsx`); Escape is
// Hunk's and always leaves the mode.
import type { ExtensionKeyboardMode, ExtensionKeyEvent } from "hunkdiff/extension";

import { moveSidebarCursor, setSidebarFocused, type SidebarMove } from "./sidebarFocus";

export const FILES_MODE_ID = "files";

const MOVES: Record<string, SidebarMove> = {
  j: "next",
  down: "next",
  k: "previous",
  up: "previous",
  g: "first",
  home: "first",
  G: "last",
  end: "last",
};

// Back to the diff; `F` is the key that entered the mode.
const EXIT_KEYS = new Set(["return", "enter", "l", "right", "F"]);

export const filesMode: ExtensionKeyboardMode = {
  id: FILES_MODE_ID,
  title: "Files",
  onEnter: () => setSidebarFocused(true),
  onExit: () => setSidebarFocused(false),
  onKey: (key) => {
    const keyName = keyNameOf(key);
    if (EXIT_KEYS.has(keyName)) return "exit";

    const move = MOVES[keyName];
    if (!move) return "pass";

    moveSidebarCursor(move);
    return "handled";
  },
};

// A printable key by the character typed (`G`), any other by its name (`down`).
function keyNameOf(key: ExtensionKeyEvent) {
  const isPrintable = key.sequence !== undefined && key.sequence.length === 1 && key.sequence >= " ";
  if (isPrintable && !key.ctrl && !key.meta && !key.option) return key.sequence as string;
  return key.name ?? "";
}
