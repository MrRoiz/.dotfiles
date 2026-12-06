// Key events as the TUI's keymaps name them, how the TUI writes a key, and
// typing into a search line.

// The keys that move a list one row.
export const ROW_MOVES = { up: -1, k: -1, down: 1, j: 1 };

// The direction each vi or arrow key points.
export const DIRECTION_KEYS = {
  h: "left", j: "down", k: "up", l: "right",
  left: "left", down: "down", up: "up", right: "right",
};

// What the key types when it types something, else its name with any modifier
// ("ctrl-b", "shift-tab", "up").
export function keyToken(e) {
  const held = e.modifiers;
  const isChord = held.control || held.alt || held.platform;
  if (isChord) return e.keystroke;

  const typed = e.key_char?.trim();
  if (typed) return typed;
  return held.shift ? `shift-${e.key}` : e.key;
}

// A key as the TUI writes it: "N" is "shift+n", "ctrl-b" is "ctrl+b", and a
// key that types one character ("-", "?") is itself.
export function keyLabel(key) {
  const isShiftedLetter = /^[A-Z]$/.test(key);
  if (isShiftedLetter) return `shift+${key.toLowerCase()}`;

  const isCharacter = [...key].length === 1;
  return isCharacter ? key : key.replaceAll("-", "+");
}

// The query after typing the key into it, or null for a key that edits no
// text (a move, Enter, Esc).
export function typeInto(query, token) {
  if (token === "backspace") return query.slice(0, -1);
  if (token === "space") return `${query} `;

  const isCharacter = [...token].length === 1;
  return isCharacter ? query + token : null;
}
