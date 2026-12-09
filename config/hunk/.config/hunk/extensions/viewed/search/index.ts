// Hunk's `/` content search, minus viewed files. Hunk's search covers every
// file on screen, collapsed or not, and can't be told to skip some, so this
// is its bundled extension (Hunk v0.25.0, MIT, Copyright (c) Modem Labs Inc.,
// packages/hunk/src/extensions/default/ui/search/index.ts) with one change:
// each command searches the files that aren't viewed. `search.ts` and
// `session.ts` are Hunk's own. The keys are taken from Hunk's search in the
// `[keybindings]` table of `hunk.toml.tpl`.
//
// `/` opens the status-line prompt; Enter jumps to the next match, `n` / `p`
// repeat it either way, wrapping, and every match is marked in the diff.
// Escape ends the search.
import type {
  ExtensionCommandContext,
  ExtensionDiffFile,
  ExtensionReviewNavigation,
  ExtensionReviewSelection,
  HunkExtensionAPI,
} from "hunkdiff/extension";

import { getViewedPatches, isViewed, type ViewedPatches } from "../store";
import type { SearchTarget } from "./search";
import { createSearchSession, formatOutcomeSpans, type SearchOutcome, type SearchPosition } from "./session";

const HIGHLIGHTER_ID = "search.matches";
const STATUS_ITEM_ID = "search.status";

const session = createSearchSession({ mode: "literal" });

export function registerSearch(hunk: HunkExtensionAPI) {
  hunk.registerLineHighlighter({
    id: HIGHLIGHTER_ID,
    highlight: ({ file }) => (isViewed(file) ? null : session.marksFor(file)),
  });

  hunk.registerCommand({ id: "find", title: "Search diff content (skips viewed files)" }, async (ctx) => {
    // The prompt reopens on the last query so Enter repeats it and Escape clears it first.
    const query = await ctx.prompts.line({
      prefix: "/",
      placeholder: "search diff (not viewed files)",
      initial: session.query ?? "",
    });
    if (query === null) return;

    if (query.trim().length === 0) {
      // Submitting an emptied prompt ends the search, like Escape.
      endSearch(ctx);
      return;
    }

    // The selection is frozen at `/`, so the search starts from where it was pressed.
    const outcome = session.search(query, searchedFiles(ctx.selection), positionOf(ctx.selection), ctx.selection.layout);
    deliver(ctx, outcome);
  });

  // Escape reaches this only when no dialog, mode or visual selection took it.
  hunk.registerCommand({ id: "endSearch", title: "End search" }, (ctx) => {
    if (session.query !== null) endSearch(ctx);
  });

  hunk.registerCommand({ id: "findNext", title: "Next search match" }, (ctx) => {
    const outcome = session.repeat("forward", searchedFiles(ctx.selection), positionOf(ctx.selection), ctx.selection.layout);
    deliver(ctx, outcome);
  });

  hunk.registerCommand({ id: "findPrevious", title: "Previous search match" }, (ctx) => {
    const outcome = session.repeat("backward", searchedFiles(ctx.selection), positionOf(ctx.selection), ctx.selection.layout);
    deliver(ctx, outcome);
  });
}

// The session rebuilds its matches whenever the file list is a new array, so
// the filtered list is kept until the files or the viewed marks change.
let cachedSearch: {
  files: readonly ExtensionDiffFile[];
  viewedPatches: ViewedPatches;
  notViewed: readonly ExtensionDiffFile[];
} | null = null;

function searchedFiles(selection: ExtensionReviewSelection) {
  const viewedPatches = getViewedPatches();
  const isCacheFresh = cachedSearch?.files === selection.files && cachedSearch.viewedPatches === viewedPatches;
  if (cachedSearch && isCacheFresh) return cachedSearch.notViewed;

  const notViewed = selection.files.filter((file) => !isViewed(file, viewedPatches));
  cachedSearch = { files: selection.files, viewedPatches, notViewed };
  return notViewed;
}

/** Drop the query, its marks and its status-row report. */
function endSearch(ctx: ExtensionCommandContext) {
  session.clear();
  ctx.highlights.refresh(HIGHLIGHTER_ID);
  ctx.statusLine.clear(STATUS_ITEM_ID);
}

/** Where the review is pointing, as the search compares positions. */
function positionOf(selection: ExtensionReviewSelection): SearchPosition {
  return {
    fileId: selection.file?.id ?? null,
    hunkIndex: selection.hunkIndex,
    currentLine: selection.currentLine,
  };
}

// The exact line when the patch numbered it, else the hunk; `revealLine`
// itself falls back to the hunk when no row shows the line.
function performNavigation(navigation: ExtensionReviewNavigation, target: SearchTarget) {
  if (target.line.lineNumber === null) {
    navigation.selectHunk(target.fileId, target.hunkIndex);
    return;
  }

  navigation.revealLine(target.fileId, target.line.side, target.line.lineNumber);
}

/** Apply one outcome: navigate on a hit, re-derive marks, and report on the status row. */
function deliver(ctx: ExtensionCommandContext, outcome: SearchOutcome) {
  if (outcome.kind === "moved") performNavigation(ctx.navigation, outcome.target);

  ctx.highlights.refresh(HIGHLIGHTER_ID);
  ctx.statusLine.set({
    id: STATUS_ITEM_ID,
    spans: formatOutcomeSpans(outcome),
    priority: 1,
  });
}
