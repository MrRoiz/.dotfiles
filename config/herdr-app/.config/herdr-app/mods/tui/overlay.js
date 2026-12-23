// Opening and closing the TUI's overlays: its own parts as dialogs or in the
// top-right corner, the app's context menu and the worktree dialog.
import { props, spaces, openOverlay, closeOverlay } from "herdr";

export const TUI_MOD = "tui";
// The size of the TUI's list dialogs, as wide as herdr's keybinds sheet; a
// longer list scrolls inside it.
const LIST_DIALOG_SIZE = { width: 640, height: 480 };
// The app keeps a popup inside the window, so one placed past its right edge
// sits against it; mods cannot read the window's width.
const PAST_RIGHT_EDGE_PX = 100000;
const CORNER_MARGIN_PX = 8;
const CONTEXT_MENU_MOD = "menu";
const CONTEXT_MENU_WIDTH_PX = 216;
const WORKTREE_MOD = "worktree";
const WORKTREE_DIALOG = { width: 440, height: 260 };

// Opens one of this mod's parts as a frameless dialog of `size` px (a list
// dialog's by default), handing it `partProps` beside its name.
export function openPart({ part, size = LIST_DIALOG_SIZE, partProps = {} }) {
  openFrameless({ part, size, partProps, placement: { kind: "dialog" } });
}

// Opens one of this mod's parts, `size` px, in the window's top-right corner,
// handing it `partProps` beside its name.
export function openCornerPart({ part, size, partProps }) {
  const corner = { x: PAST_RIGHT_EDGE_PX, y: CORNER_MARGIN_PX };
  openFrameless({ part, size, partProps, placement: { kind: "popup", at: corner } });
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

// Opens one of this mod's parts without the app's frame, as it draws its own.
function openFrameless({ part, size, partProps, placement }) {
  openOverlay({
    mod: TUI_MOD,
    frame: "none",
    ...placement,
    ...size,
    props: { part, ...partProps },
  });
}
