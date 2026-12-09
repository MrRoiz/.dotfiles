// `y` copies a Claude Code reference to what you point at: the visual
// selection's lines (`@src/app.ts:10-14`), else the current line
// (`@src/app.ts:42`), else the selected hunk. `Y` copies the content instead:
// the selection's text, else the hunk's. A `#L42` suffix kept Claude Code
// from attaching the file. The keys live in `[keybindings]` in `hunk.toml.tpl`.
//
// Extensions can't read the visual selection, so `v` runs through here and
// records the line it starts on; the selection's other end is the current line.
import { spawn } from "node:child_process";
import type { ExtensionReviewSelection, HunkExtensionAPI } from "hunkdiff/extension";

type SourceLine = NonNullable<ExtensionReviewSelection["currentLine"]>;

// Where the last `v` started; it belongs to the selection while one is active.
let selectionStart: { fileId: string; line: SourceLine } | null = null;

export default function (hunk: HunkExtensionAPI) {
  hunk.registerCommand({ id: "startSelection", title: "Start visual selection" }, (ctx) => {
    const { file, currentLine } = ctx.selection;
    selectionStart = file && currentLine ? { fileId: file.id, line: currentLine } : null;
    // Started from inside the `v` key's own command, the selection doesn't
    // stick; once Hunk has finished with the key it does.
    setTimeout(() => ctx.commands.execute("hunk.review.startVisualSelection"), 0);
  });

  hunk.registerCommand({ id: "copyReference", title: "Copy Claude Code reference" }, async (ctx) => {
    const hasVisualSelection = ctx.commands.isEnabled("hunk.review.copySelection");
    const reference = claudeReference(ctx.selection, hasVisualSelection);
    if (reference === null) return;

    if (hasVisualSelection) ctx.commands.execute("hunk.review.clearSelection");

    try {
      await copyToClipboard(reference);
    } catch (error) {
      ctx.notify(`Could not copy ${reference}: ${(error as Error).message}`, "error");
      return;
    }
    ctx.notify(`Copied ${reference}`);
  });

  hunk.registerCommand({ id: "copyContent", title: "Copy selection or hunk" }, (ctx) => {
    // Disabled, and so `false`, when there is no visual selection.
    const isSelectionCopied = ctx.commands.execute("hunk.review.copySelection");
    if (!isSelectionCopied) ctx.commands.execute("hunk.review.copySelectedHunk");
  });
}

function claudeReference(selection: ExtensionReviewSelection, hasVisualSelection: boolean) {
  const { file } = selection;
  if (!file) return null;

  const selectedLines = hasVisualSelection ? visualSelectionLines(selection) : null;
  const lines = selectedLines ?? pointedLines(selection);
  return lines === null ? `@${file.path}` : `@${file.path}:${lines}`;
}

// New-side lines only: a removed line no longer exists for Claude to read.
// shortcut: an end on a removed line drops out, so the range starts or stops
// at the other end; mouse selections have no recorded start.
function visualSelectionLines({ file, currentLine }: ExtensionReviewSelection) {
  const startLine = selectionStart?.fileId === file?.id ? selectionStart?.line : null;
  const ends = [startLine, currentLine].filter((line) => line?.side === "new") as SourceLine[];
  if (ends.length === 0) return null;

  const lineNumbers = ends.map((end) => end.line);
  return lineSpan(Math.min(...lineNumbers), Math.max(...lineNumbers));
}

function pointedLines({ file, hunkIndex, currentLine }: ExtensionReviewSelection) {
  if (currentLine?.side === "new") return lineSpan(currentLine.line, currentLine.line);

  const hunk = hunkIndex === null ? undefined : file?.hunks?.[hunkIndex];
  const range = hunk?.newRange;
  const isLineRange = range !== undefined && range[0] >= 1 && range[1] >= range[0];
  if (!isLineRange) return null;

  return lineSpan(range[0], range[1]);
}

function lineSpan(start: number, end: number) {
  return start === end ? `${start}` : `${start}-${end}`;
}

// `exit`, not `close`: wl-copy leaves a child serving the clipboard that would
// hold any piped output open until the clipboard changes.
function copyToClipboard(text: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn("wl-copy", [], { stdio: ["pipe", "ignore", "ignore"] });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`wl-copy exited with ${code}`));
    });
    child.stdin.end(text);
  });
}
