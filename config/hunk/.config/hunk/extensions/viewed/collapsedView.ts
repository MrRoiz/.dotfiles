// The file view a viewed file switches to: one row per hunk instead of its diff.
import type {
  ExtensionDiffFile,
  ExtensionDiffHunk,
  ExtensionFileViewLayout,
  ExtensionFileViewRow,
  ExtensionFileViewSourceRange,
  ExtensionFileViewSpan,
} from "hunkdiff/extension";

// One row per hunk, bound to the hunk's source lines: line steps (`j`/`k`)
// only land on bound rows, and Hunk ties each bound row to exactly one hunk.
// A file with no hunks (binary, skipped) gets one unbound summary row.
export function collapsedLayout(file: ExtensionDiffFile): ExtensionFileViewLayout {
  const hunks = file.hunks ?? [];
  if (hunks.length === 0) {
    return { rows: [{ id: "summary", spans: summarySpans(file) }], hunkRows: [] };
  }

  const rows: ExtensionFileViewRow[] = hunks.map((hunk, index) => {
    const hunkSpan: ExtensionFileViewSpan = { text: `  ${hunk.header}`, tone: "muted" };
    const spans = index === 0 ? [...summarySpans(file), hunkSpan] : [hunkSpan];
    const sourceRange = hunkSourceRange(hunk);

    return {
      id: `hunk:${index}`,
      spans,
      sourceRanges: sourceRange ? [sourceRange] : undefined,
    };
  });

  return {
    rows,
    hunkRows: hunks.map((_hunk, index) => ({ startRow: index, endRow: index })),
  };
}

// The new side's lines, or the old side's for a hunk that only removes.
function hunkSourceRange(hunk: ExtensionDiffHunk): ExtensionFileViewSourceRange | null {
  if (isLineRange(hunk.newRange)) return { side: "new", range: hunk.newRange };
  if (isLineRange(hunk.oldRange)) return { side: "old", range: hunk.oldRange };
  return null;
}

function isLineRange(range: readonly [number, number] | undefined): range is [number, number] {
  return range !== undefined && range[0] >= 1 && range[1] >= range[0];
}

function summarySpans(file: ExtensionDiffFile): ExtensionFileViewSpan[] {
  const hunkCount = file.hunks?.length ?? 0;
  const hunkNoun = hunkCount === 1 ? "hunk" : "hunks";
  const { additions, deletions } = file.stats;

  return [
    { text: " Viewed", tone: "accent", attributes: ["bold"] },
    { text: `  ${hunkCount} ${hunkNoun} hidden  `, tone: "muted" },
    { text: `+${additions}`, tone: "added" },
    { text: " " },
    { text: `-${deletions}`, tone: "removed" },
    { text: "  - to expand", tone: "muted" },
  ];
}
