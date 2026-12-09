// Which files are viewed, shared by the command, the collapsed view and the
// files pane. Session-only. A path is viewed at the patch it was marked with,
// so a file whose diff changes is no longer viewed.
import type { ExtensionDiffFile } from "hunkdiff/extension";

export type ViewedPatches = ReadonlyMap<string, string>;

// Replaced, never mutated, so React's useSyncExternalStore sees each change.
let viewedPatches: ViewedPatches = new Map();
const listeners = new Set<() => void>();

export function getViewedPatches() {
  return viewedPatches;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isViewed(file: ExtensionDiffFile, patches: ViewedPatches = viewedPatches) {
  return patches.get(file.path) === file.patch;
}

/** Mark the files viewed, or unmark them when every one already is. */
export function toggleViewed(files: readonly ExtensionDiffFile[]) {
  const isMarking = !files.every((file) => isViewed(file));
  const next = new Map(viewedPatches);

  for (const file of files) {
    if (isMarking) {
      next.set(file.path, file.patch);
    } else {
      next.delete(file.path);
    }
  }

  viewedPatches = next;
  for (const listener of listeners) listener();
}
