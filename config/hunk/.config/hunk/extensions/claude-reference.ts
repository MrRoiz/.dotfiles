// `y` copies what you point Claude Code at. With a visual selection it is
// Hunk's own copy of the selected text; without one it is a Claude Code
// reference to the current line (`@src/app.ts:42`) or, when there is no
// current line, the selected hunk (`@src/app.ts:10-18`). A `#L42` suffix kept
// Claude Code from attaching the file. Extensions can't read the visual
// selection's lines, so a selection can't become a reference.
// The key lives in the `[keybindings]` table of `hunk.toml.tpl`.
import { spawn } from "node:child_process";
import type { ExtensionReviewSelection, HunkExtensionAPI } from "hunkdiff/extension";

export default function (hunk: HunkExtensionAPI) {
  hunk.registerCommand({ id: "copy", title: "Copy selection or Claude Code reference" }, async (ctx) => {
    // Disabled, and so `false`, when there is no visual selection.
    const isSelectionCopied = ctx.commands.execute("hunk.review.copySelection");
    if (isSelectionCopied) return;

    const reference = claudeReference(ctx.selection);
    if (reference === null) return;

    try {
      await copyToClipboard(reference);
    } catch (error) {
      ctx.notify(`Could not copy ${reference}: ${(error as Error).message}`, "error");
      return;
    }
    ctx.notify(`Copied ${reference}`);
  });
}

function claudeReference(selection: ExtensionReviewSelection) {
  const { file } = selection;
  if (!file) return null;

  const lines = referencedLines(selection);
  return lines === null ? `@${file.path}` : `@${file.path}:${lines}`;
}

// New-side lines only: a removed line no longer exists for Claude to read.
function referencedLines({ file, hunkIndex, currentLine }: ExtensionReviewSelection) {
  if (currentLine?.side === "new") return `${currentLine.line}`;

  const hunk = hunkIndex === null ? undefined : file?.hunks?.[hunkIndex];
  const range = hunk?.newRange;
  const isLineRange = range !== undefined && range[0] >= 1 && range[1] >= range[0];
  if (!isLineRange) return null;

  return range[0] === range[1] ? `${range[0]}` : `${range[0]}-${range[1]}`;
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
