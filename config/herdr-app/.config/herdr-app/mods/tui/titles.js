// Terminal titles as the TUI shows them.

// Drops the status glyph or spinner an agent puts first in its title, as the
// TUI's terminal_title_stripped does.
export function stripTitle(title) {
  return (title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}~/]+/u, "").trim();
}
