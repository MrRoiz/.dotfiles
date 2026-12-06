// Opening and closing the TUI's overlays: its own parts as dialogs, the
// app's context menu and the worktree dialog.
import { props, spaces, openOverlay, closeOverlay } from "herdr";

export const TUI_MOD = "tui";
// The size the TUI's dialogs share, as wide as herdr's keybinds sheet; a
// longer list scrolls inside it.
const OVERLAY_WIDTH_PX = 640;
const OVERLAY_HEIGHT_PX = 480;
const CONTEXT_MENU_MOD = "menu";
const CONTEXT_MENU_WIDTH_PX = 216;
const WORKTREE_MOD = "worktree";
const WORKTREE_DIALOG = { width: 440, height: 260 };

// Opens one of this mod's parts as a frameless dialog.
export function openPart(part) {
  openOverlay({
    mod: TUI_MOD,
    kind: "dialog",
    frame: "none",
    width: OVERLAY_WIDTH_PX,
    height: OVERLAY_HEIGHT_PX,
    props: { part },
  });
}

// Closes the overlay the calling part is drawn in.
export function closeSelf() {
  closeOverlay(props().overlay);
}

// The app's right-click menu for `target`, on its `tab` ("space", "tab").
export function openContextMenu({ tab, target }) {
  openOverlay({
    mod: CONTEXT_MENU_MOD,
    kind: "popup",
    width: CONTEXT_MENU_WIDTH_PX,
    props: { tab, target },
  });
}

// The app's new-worktree dialog for the active space.
export function openWorktreeDialog() {
  const space = spaces().find((s) => s.active);
  if (!space) return;

  openOverlay({
    mod: WORKTREE_MOD,
    kind: "dialog",
    ...WORKTREE_DIALOG,
    props: { space: space.id, action: "new" },
  });
}
