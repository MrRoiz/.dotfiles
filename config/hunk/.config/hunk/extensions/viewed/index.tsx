// Mark files viewed, like GitHub's checkbox. `V` collapses the selected file
// to one row per hunk and `V` again expands it; the files pane replaces
// Hunk's with a progress bar and "Not viewed" / "Viewed" groups, and `F`
// moves keyboard focus into it (`filesMode.ts`). A viewed file whose diff
// changes (a `--watch` reload) shows again in full.
//
// Hunk has no collapsed state for files, so the collapse is a file view: Hunk
// keeps a file's chosen view per file across reloads. It is session-only, and
// a reload that adds or drops files renumbers them, which expands viewed files.
import type { HunkExtensionAPI } from "hunkdiff/extension";

import { collapsedLayout } from "./collapsedView";
import { FILES_MODE_ID, filesMode } from "./filesMode";
import { FilesPane } from "./FilesPane";
import { nextSidebarFileId, requestSidebarFile } from "./sidebarFocus";
import { isViewed, toggleViewed } from "./store";

const COLLAPSED_VIEW_ID = "collapsed";

export default function (hunk: HunkExtensionAPI) {
  hunk.registerFileView({
    id: COLLAPSED_VIEW_ID,
    title: "Viewed (collapsed)",
    matches: (file) => isViewed(file),
    layout: ({ file }) => collapsedLayout(file),
  });

  hunk.registerPane({
    id: "files",
    title: "Files",
    replaces: "hunk:files",
    component: FilesPane,
  });

  hunk.registerKeyboardMode(filesMode);

  hunk.registerCommand({ id: "focusFiles", title: "Move through the files pane", key: "F" }, (ctx) => {
    ctx.panes.open("files");
    ctx.keyboardModes.enterMode(FILES_MODE_ID);
  });

  hunk.registerCommand({ id: "toggle", title: "Toggle file viewed", key: "V" }, (ctx) => {
    const file = ctx.selection.file;
    if (!file) return;

    // In the files pane a viewed file moves to the "Viewed" group, so the
    // cursor goes on to the file that was below it instead.
    const nextFileId = ctx.keyboardModes.isActive(FILES_MODE_ID) ? nextSidebarFileId() : null;
    const isNowViewed = toggleViewed(file);
    ctx.fileViews.select(isNowViewed ? COLLAPSED_VIEW_ID : null);

    if (isNowViewed && nextFileId !== null) requestSidebarFile(nextFileId);
  });
}
