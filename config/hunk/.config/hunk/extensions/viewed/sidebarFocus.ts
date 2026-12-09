// Keyboard focus for the files pane. The keyboard mode that owns the keys
// can't navigate the review, but the pane's actions can: the mode records a
// requested file here and the pane selects it. The pane reports the order it
// shows files in, so moves follow the sidebar rather than the review stream.
export type SidebarMove = "next" | "previous" | "first" | "last";

export interface SidebarFocusState {
  isFocused: boolean;
  // `sequence` makes a repeated request for the same file a new value.
  request: { fileId: string; sequence: number } | null;
}

let state: SidebarFocusState = { isFocused: false, request: null };
let sidebarFileIds: readonly string[] = [];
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

/** Record what the pane shows: its files top to bottom and the selected one. */
export function reportSidebar(fileIds: readonly string[], selected: string | null) {
  sidebarFileIds = fileIds;
  selectedFileId = selected;
}

export function moveSidebarSelection(move: SidebarMove) {
  const fileId = targetFileId(move);
  if (fileId !== null) requestSidebarFile(fileId);
}

/** The file below the selected one, as the sidebar shows them now. */
export function nextSidebarFileId() {
  const currentIndex = selectedFileId === null ? -1 : sidebarFileIds.indexOf(selectedFileId);
  return sidebarFileIds[currentIndex + 1] ?? null;
}

export function requestSidebarFile(fileId: string) {
  const sequence = (state.request?.sequence ?? 0) + 1;
  publish({ ...state, request: { fileId, sequence } });
}

function targetFileId(move: SidebarMove) {
  const lastIndex = sidebarFileIds.length - 1;
  if (lastIndex < 0) return null;

  const currentIndex = selectedFileId === null ? -1 : sidebarFileIds.indexOf(selectedFileId);
  const targetIndex = {
    next: Math.min(currentIndex + 1, lastIndex),
    previous: Math.max(currentIndex - 1, 0),
    first: 0,
    last: lastIndex,
  }[move];

  return sidebarFileIds[targetIndex];
}

function publish(next: SidebarFocusState) {
  state = next;
  for (const listener of listeners) listener();
}
