// Terminal titles as the TUI shows them.

// A ticket number a name starts with ("BRT-1827"), and what separates it from
// the rest.
const LEADING_TICKET = /^([A-Z][A-Z0-9]*-\d+)(?:[\s:·-]+|$)/;

// Drops the status glyph or spinner an agent puts first in its title, as the
// TUI's terminal_title_stripped does.
export function stripTitle(title) {
  return (title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}~/]+/u, "").trim();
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
