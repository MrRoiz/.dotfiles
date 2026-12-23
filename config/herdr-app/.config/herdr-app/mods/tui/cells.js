// The TUI's look, shared by every part: the terminals' font and size
// (settings.json, from templates/herdr-app, matching kitty), rows one
// terminal line high, the status symbols of herdr's
// `status_indicators = "symbols"`, the row highlight, labels set into borders,
// section headings, key hints and branch labels.
// Colors are theme() names only, so the Omarchy theme drives them.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { settings, theme } from "herdr";

// Herdr's own terminal font when neither settings.json nor the layout sets one.
const DEFAULT_FONT = "JetBrains Mono";
const DEFAULT_FONT_SIZE_PX = 14;
const LINE_HEIGHT_RATIO = 1.5;
// A monospace cell is this share of the font size wide (JetBrains Mono: 600/1000).
const CHAR_WIDTH_RATIO = 0.6;
export const ROW_PADDING_PX = 6;
export const BORDER_PX = 1;
// The corners of a rounded frame: a dialog's, a space's box.
export const FRAME_RADIUS_PX = 6;
// The accent bar on the edge of a selected row or tab.
export const ACCENT_BAR_PX = 2;
// The theme color of destructive actions (closing what ends terminals): the
// theme's red.
export const DESTRUCTIVE_COLOR = "ansi1";
// No color at all, so an unselected row keeps its bar's room.
export const TRANSPARENT = "#00000000";
// Nerd Font's git branch glyph (nf-dev-git_branch).
const GIT_BRANCH_ICON = "\ue725";
const HINT_SEPARATOR = "·";
const SPINNER_FRAMES = ["◐", "◓", "◑", "◒"];
const SPINNER_FRAME_MS = 150;

const STATUS_SYMBOLS = {
  blocked: "▲",
  done: "✓",
  idle: "○",
};
const NO_STATUS_SYMBOL = "·";

// The font, its size, one terminal line's height and one cell's width.
export function cellMetrics() {
  const look = settings();
  const font = look.font ?? DEFAULT_FONT;
  const size = look.font_size ?? DEFAULT_FONT_SIZE_PX;
  const line = Math.round(size * LINE_HEIGHT_RATIO);
  const charWidth = size * CHAR_WIDTH_RATIO;
  return { font, size, line, charWidth };
}

// One status symbol in its theme color; working spins natively, no timer.
export function statusSymbol(status) {
  const symbol = div().flex_none().text_color(statusColor(status));

  if (status === "working") return symbol.frames(SPINNER_FRAMES, SPINNER_FRAME_MS);
  return symbol.child(STATUS_SYMBOLS[status] ?? NO_STATUS_SYMBOL);
}

// A status's theme color (working, blocked, done, idle); dim without one.
export function statusColor(status) {
  const t = theme();
  return t[status] ?? t.dim;
}

// A list row's highlight: when active, the selection shade with an accent bar
// on its left edge; otherwise a hover shade.
export function highlightRow(row, isActive) {
  const t = theme();
  return row
    .border_l(ACCENT_BAR_PX)
    .border_color(isActive ? t.accent : TRANSPARENT)
    .when(isActive, (el) => el.bg(t.selection))
    .hover((style) => style.bg(isActive ? t.selection : t.hover));
}

// Text set into a frame's border, which it interrupts. The app draws a border
// over what is inside it, so place the label after the frame, not in it.
export function borderLabel(text) {
  const { line, charWidth } = cellMetrics();
  return div()
    .h(line)
    .min_w(0)
    .px(charWidth / 2)
    .flex()
    .items_center()
    .bg(theme().background)
    .child(div().truncate().child(text));
}

// A section heading: its name in the accent color, a dim count if given and a
// rule running to the right edge.
export function sectionHeading({ text, count }) {
  const t = theme();
  const { line, charWidth } = cellMetrics();
  const hasCount = count !== undefined;
  const label = div().flex_none().font_bold().text_color(t.accent).child(text);
  const tally = div().flex_none().pl(charWidth).text_color(t.dim).child(String(count));
  const rule = div().flex_1().ml(charWidth).h(BORDER_PX).bg(t.border);

  return h_flex()
    .h(line)
    .flex_none()
    .items_center()
    .child(label)
    .when(hasCount, (el) => el.child(tally))
    .child(rule);
}

// A line of key hints, given as [key, action, color?] triples: each key in
// its theme color (the accent by default) and what it does dimmed,
// dot-separated.
export function hintLine(hints) {
  const t = theme();
  const { line, charWidth } = cellMetrics();
  const dot = () => div().flex_none().px(charWidth).text_color(t.dim).child(HINT_SEPARATOR);
  const hint = ([key, action, color = "accent"]) => [
    div().flex_none().text_color(t[color]).child(key),
    div().flex_none().pl(charWidth).text_color(t.dim).child(action),
  ];
  const parts = hints.flatMap((pair, index) => (index ? [dot(), ...hint(pair)] : hint(pair)));

  return h_flex().h(line).flex_none().items_center().overflow_hidden().children(parts);
}

// A space's git branch behind the branch glyph.
export function branchLabel(space) {
  return `${GIT_BRANCH_ICON} ${space.branch}`;
}
