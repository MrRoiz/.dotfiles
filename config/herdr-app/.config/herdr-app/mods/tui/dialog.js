// What the TUI's dialogs draw: the dialog itself, search and input lines and
// rule, a list that scrolls in whole rows, and a short prompt's size.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { settings, theme } from "herdr";
import { cellMetrics, borderLabel, ROW_PADDING_PX, BORDER_PX, FRAME_RADIUS_PX } from "./cells.js";

const SEARCH_PROMPT = "/ ";
const SEARCH_CURSOR = "▏";
// How many cells wide a short prompt (rename, confirm) is.
const PROMPT_COLUMNS = 52;

// A whole dialog, framed as dialogFrame says, that hands the keys typed in it
// to `view` (its focus `handle` and its `handleKey`).
export function dialog({ id, view, ...frame }) {
  return v_flex()
    .id(id)
    .track_focus(view.handle)
    .on_key_down((e, cx) => view.handleKey(e, cx))
    .size_full()
    .child(dialogFrame(frame));
}

// A dialog's box: a rounded border in theme color `color` (the accent by
// default) with `title` set into its top edge and, if given, `badge` at that
// edge's right end; `body` fills the box.
function dialogFrame({ title, badge, body, color = "accent" }) {
  const t = theme();
  const { line, charWidth } = cellMetrics();
  const halfLine = line / 2;
  const onTopEdge = (text) => borderLabel(text).absolute().top(0);

  const box = v_flex()
    .flex_1()
    .min_h(0)
    .mt(halfLine)
    .pt(halfLine)
    .px(ROW_PADDING_PX)
    .border(BORDER_PX)
    .border_color(t[color])
    .rounded(FRAME_RADIUS_PX)
    .child(body);
  const titleLabel = onTopEdge(title).left(charWidth).font_bold().text_color(t[color]);
  const badgeLabel = () => onTopEdge(badge).right(charWidth).text_color(t.dim);

  return v_flex()
    .relative()
    .size_full()
    .child(box)
    .child(titleLabel)
    .when(Boolean(badge), (el) => el.child(badgeLabel()));
}

// "/ text", dim when it is a placeholder, with the cursor while editing:
// after typed text, but before a placeholder, which stands in for nothing
// typed. `trailing` sits at the right end (a count).
export function searchLine({ text, isPlaceholder, isEditing, trailing = "" }) {
  const t = theme();
  const { line } = cellMetrics();
  const prompt = div().flex_none().text_color(t.dim).child(SEARCH_PROMPT);
  const label = div().truncate().text_color(isPlaceholder ? t.dim : t.foreground).child(text);
  const cursor = div().flex_none().text_color(t.accent).child(SEARCH_CURSOR);
  const end = div().flex_none().text_color(t.dim).child(trailing);
  const hasCursorBeforeText = isEditing && isPlaceholder;
  const hasCursorAfterText = isEditing && !isPlaceholder;

  return h_flex()
    .h(line)
    .flex_none()
    .items_center()
    .child(prompt)
    .when(hasCursorBeforeText, (el) => el.child(cursor))
    .child(label)
    .when(hasCursorAfterText, (el) => el.child(cursor))
    .child(div().flex_1())
    .child(end);
}

// Text being typed, with the cursor after it; `placeholder` dims in its place
// while it is empty.
export function inputLine({ text, placeholder }) {
  const t = theme();
  const { line } = cellMetrics();
  const isEmpty = text === "";
  const typed = div().truncate().text_color(t.foreground).child(text);
  const cursor = div().flex_none().text_color(t.accent).child(SEARCH_CURSOR);
  const hint = div().truncate().text_color(t.dim).child(placeholder);

  return h_flex()
    .h(line)
    .flex_none()
    .items_center()
    .child(typed)
    .child(cursor)
    .when(isEmpty, (el) => el.child(hint));
}

// The overlay size, in px, of a short prompt `rows` lines high: the rows, the
// frame's border, and the half lines its title edge takes above them.
export function promptSize(rows) {
  const { line, charWidth } = cellMetrics();
  const titleEdge = line;
  const sides = 2 * (ROW_PADDING_PX + BORDER_PX);

  return {
    width: Math.ceil(PROMPT_COLUMNS * charWidth + sides),
    height: titleEdge + rows * line + 2 * BORDER_PX,
  };
}

// A full-width rule through the middle of one row.
export function separator() {
  const t = theme();
  const { line } = cellMetrics();
  const rule = div().w_full().h(BORDER_PX).bg(t.border);
  return div().h(line).flex_none().flex().items_center().child(rule);
}

// The rows of a list that fit its box, as many as its measured height holds.
export class RowWindow {
  constructor() {
    this.topRow = 0;
    this.heightPx = 0;
  }

  capacity() {
    const { line } = cellMetrics();
    return Math.max(1, Math.floor(this.heightPx / line));
  }

  scrollToTop() {
    this.topRow = 0;
  }

  scrollBy(rows) {
    this.topRow += rows;
  }

  scrollByPages(pages) {
    this.topRow += pages * this.capacity();
  }

  // Scrolls as little as it takes to show rows `first` through `last`.
  reveal({ first, last }) {
    const capacity = this.capacity();
    if (first < this.topRow) this.topRow = first;

    const lastShown = this.topRow + capacity - 1;
    if (last > lastShown) this.topRow = last - capacity + 1;
  }

  // The rows in view, never scrolled past either end.
  visible(rows) {
    const capacity = this.capacity();
    const lastTop = Math.max(0, rows.length - capacity);
    this.topRow = Math.min(lastTop, Math.max(0, this.topRow));
    return rows.slice(this.topRow, this.topRow + capacity);
  }

  // The list's box, filling the space left, drawing `rows` (elements already
  // cut to visible()) or `emptyText`; it reports its height here.
  list({ id, rows, emptyText }) {
    const t = theme();
    const { line } = cellMetrics();
    const empty = div().h(line).text_color(t.muted).child(emptyText);

    return v_flex()
      .id(id)
      .flex_1()
      .min_h(0)
      .overflow_hidden()
      .on_size_change((size, cx) => {
        this.heightPx = size.height / settings().zoom;
        cx.notify();
      })
      .when(!rows.length, (el) => el.child(empty))
      .children(rows);
  }
}
