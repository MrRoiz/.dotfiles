// Tab and pane names and terminal titles as the TUI shows them.

// A ticket number a name starts with ("BRT-1827"), and what separates it from
// the rest.
const LEADING_TICKET = /^([A-Z][A-Z0-9]*-\d+)(?:[\s:·-]+|$)/;

// A tab in text, by its number and the name someone gave it, if any.
export function tabLabel(tab) {
  return tab.named ? `${tab.index}:${tab.name}` : `tab ${tab.index}`;
}

// A name someone gave the pane, else the program it runs: its title is the
// terminal's id ("t2c") until the program sets one. A mod pane runs none, and
// its title is its mod.
export function paneName(pane) {
  return pane.name ?? pane.program?.name ?? pane.title;
}

// Drops the status glyph or spinner an agent puts first in its title, as the
// TUI's terminal_title_stripped does.
export function stripTitle(title) {
  return (title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}~/]+/u, "").trim();
}

// The ticket number a space's name starts with, else the whole name: enough to
// know the space by where room is short.
export function shortSpaceName(name) {
  const [, ticket] = name.match(LEADING_TICKET) ?? [];
  return ticket ?? name;
}

// Drops the ticket number `title` starts with when the space's name starts
// with the same one, unless nothing else is left.
export function dropSharedTicket({ title, spaceName }) {
  const [prefix, ticket] = title.match(LEADING_TICKET) ?? [];
  const [, spaceTicket] = spaceName.match(LEADING_TICKET) ?? [];
  const isShared = ticket !== undefined && ticket === spaceTicket;
  if (!isShared) return title;

  return title.slice(prefix.length) || title;
}
