// Mark files viewed, like GitHub's checkbox. `-` collapses the selected file
// to one row per hunk and `-` again expands it; the files pane replaces
// Hunk's with a progress bar and "Not viewed" / "Viewed" groups, and `F`
// moves keyboard focus into it (`filesMode.ts`), where `-` marks the file or
// whole folder under the cursor. A viewed file whose diff changes (a
// `--watch` reload) shows again in full, and `/` search skips viewed files
// (`search/`). Session-only.
//
// Hunk has no collapsed state for files, so the collapse is a file view. Hunk
// switches the view of the selected file only, so the view stays on for every
// file and lays out just the viewed ones; the rest get `null`, raw diff. A
// reload that adds files may leave one without the view until the next `-`.
import type { ExtensionCommandContext, HunkExtensionAPI } from "hunkdiff/extension";

import { collapsedLayout } from "./collapsedView";
import { FILES_MODE_ID, filesMode } from "./filesMode";
import { FilesPane } from "./FilesPane";
import { registerSearch } from "./search";
import { cursorFiles, putCursorOn, rowAfterCursor } from "./sidebarFocus";
import { isViewed, toggleViewed } from "./store";

const COLLAPSED_VIEW_ID = "collapsed";

export default function (hunk: HunkExtensionAPI) {
  hunk.registerFileView({
    id: COLLAPSED_VIEW_ID,
    title: "Collapse viewed files",
    matches: () => true,
    layout: ({ file }) => (isViewed(file) ? collapsedLayout(file) : null),
  });

  hunk.registerPane({
    id: "files",
    title: "Files",
    replaces: "hunk:files",
    component: FilesPane,
  });

  hunk.registerKeyboardMode(filesMode);
  registerSearch(hunk);

  hunk.registerCommand({ id: "focusFiles", title: "Move through the files pane", key: "F" }, (ctx) => {
    ctx.panes.open("files");
    ctx.keyboardModes.enterMode(FILES_MODE_ID);
  });

  hunk.registerCommand({ id: "toggle", title: "Toggle viewed", key: "-" }, async (ctx) => {
    const isInFilesPane = ctx.keyboardModes.isActive(FILES_MODE_ID);
    const files = isInFilesPane ? cursorFiles() : selectedFiles(ctx);
    if (files.length === 0) return;

    // In the files pane the marked rows move to the other group, so the
    // cursor goes on to the row that was below them.
    const nextRow = isInFilesPane ? rowAfterCursor() : null;
    toggleViewed(files);
    if (nextRow) putCursorOn(nextRow);

    await showCollapsedViewOnEveryFile(ctx);
  });
}

function selectedFiles(ctx: ExtensionCommandContext) {
  const file = ctx.selection.file;
  return file ? [file] : [];
}

async function showCollapsedViewOnEveryFile(ctx: ExtensionCommandContext) {
  ctx.fileViews.select(COLLAPSED_VIEW_ID);
  ctx.fileViews.refresh(COLLAPSED_VIEW_ID);

  // Hunk copies the selected file's view to the others only once it has
  // re-rendered with that view; a no-op once every file has it.
  await new Promise((resolve) => setTimeout(resolve, 0));
  ctx.commands.execute("hunk.view.applyFilePresentationToAllMatching");
}
