// Keyboard focus for the files pane. The keyboard mode that owns the keys
// can't navigate the review, but the pane's actions can: the mode moves a
// cursor here and the pane selects the file under it. The cursor stands on
// Hunk's selected file or on a folder row, which Hunk can't select. The pane
// reports its rows, so moves follow the sidebar rather than the review stream.
import type { ExtensionDiffFile } from "hunkdiff/extension";

import type { TreeRow } from "./fileTree";

export type SidebarMove = "next" | "previous" | "first" | "last";

export interface SidebarFocusState {
  isFocused: boolean;
  /** The folder row the cursor is on; `null` puts it on the selected file. */
  folderKey: string | null;
  // `sequence` makes a repeated request for the same file a new value.
  request: { fileId: string; sequence: number } | null;
}

let state: SidebarFocusState = { isFocused: false, folderKey: null, request: null };
let sidebarRows: readonly TreeRow[] = [];
let selectedFileId: string | null = null;
const listeners = new Set<() => void>();

export function getSidebarFocus() {
  return state;
}

export function subscribeSidebarFocus(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setSidebarFocused(isFocused: boolean) {
  publish({ ...state, isFocused });
}

/** Record what the pane shows: its rows top to bottom and the selected file. */
export function reportSidebar(rows: readonly TreeRow[], selected: string | null) {
  sidebarRows = rows;
  selectedFileId = selected;
}

export function moveSidebarCursor(move: SidebarMove) {
  const lastIndex = sidebarRows.length - 1;
  if (lastIndex < 0) return;

  const currentIndex = cursorIndex();
  const targetIndex = {
    next: Math.min(currentIndex + 1, lastIndex),
    previous: Math.max(currentIndex - 1, 0),
    first: 0,
    last: lastIndex,
  }[move];

  putCursorOn(sidebarRows[targetIndex]);
}

/** The files under the cursor: its file, or every file in its folder. */
export function cursorFiles(): readonly ExtensionDiffFile[] {
  const row = sidebarRows[cursorIndex()];
  if (!row) return [];
  return row.kind === "file" ? [row.file] : row.files;
}

/** The row below the cursor's file or folder, past the folder's contents. */
export function rowAfterCursor() {
  const index = cursorIndex();
  const cursorRow = sidebarRows[index];
  if (!cursorRow) return null;

  const rowsBelow = sidebarRows.slice(index + 1);
  return rowsBelow.find((row) => row.depth <= cursorRow.depth) ?? null;
}

export function putCursorOn(row: TreeRow) {
  if (row.kind === "file") {
    requestSidebarFile(row.file.id);
    return;
  }

  publish({ ...state, folderKey: row.key });
}

export function requestSidebarFile(fileId: string) {
  const sequence = (state.request?.sequence ?? 0) + 1;
  publish({ ...state, folderKey: null, request: { fileId, sequence } });
}

/** Put the cursor back on the selected file, e.g. after the review moved it. */
export function clearFolderCursor() {
  if (state.folderKey !== null) publish({ ...state, folderKey: null });
}

function cursorIndex() {
  if (state.folderKey !== null) {
    const folderIndex = sidebarRows.findIndex((row) => row.key === state.folderKey);
    if (folderIndex >= 0) return folderIndex;
  }

  return sidebarRows.findIndex((row) => row.kind === "file" && row.file.id === selectedFileId);
}

function publish(next: SidebarFocusState) {
  state = next;
  for (const listener of listeners) listener();
}
