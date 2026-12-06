// herdr's keybinds list (prefix ?): every prefix key by section, filtered by
// typing after `/`, scrolled with j/k/↑↓/pgup/pgdn; Esc or Enter closes.
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme } from "herdr";
import { cellMetrics, sectionHeading, hintLine, DESTRUCTIVE_COLOR } from "../cells.js";
import { keyToken, keyLabel, typeInto, ROW_MOVES } from "../keys.js";
import { dialogFrame, searchLine, separator, RowWindow } from "../dialog.js";
import { closeSelf } from "../overlay.js";
import { PREFIX_ACTIONS, PREFIX_SECTIONS, prefixKey, shownKey } from "./actions.js";

const TITLE = "keybinds";
const CLOSE_BADGE = "esc close";
const PLACEHOLDER = "press / to filter by command or shortcut";
const EMPTY = "no matching keybinds";
const HINTS = [
  ["/", "search"],
  ["j/k/↑↓/pgup/pgdn", "scroll"],
  ["esc/enter", "close"],
];
const PREFIX_LABEL = "prefix mode";
const KEY_COLUMN_CHARS = 29;
const SCROLL_THUMB = "▐";
const CLOSE_KEYS = new Set(["escape", "enter"]);
const PAGE_MOVES = { pagedown: 1, pageup: -1 };

// Every listed action as the sheet writes it; the table does not change.
const ACTION_BINDINGS = PREFIX_ACTIONS
  .filter((action) => action.section)
  .map((action) => ({
    section: action.section,
    keys: `prefix+${shownKey(action)}`,
    label: action.label,
    isDestructive: Boolean(action.isDestructive),
  }));

export class KeybindsSheet {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.query = "";
    this.isFiltering = false;
    this.window = new RowWindow();
  }

  handleKey(e, cx) {
    const token = keyToken(e);
    cx.stop_propagation();

    if (this.isFiltering) this.filterKey(token);
    else this.browseKey(token);
    cx.notify();
  }

  browseKey(token) {
    if (CLOSE_KEYS.has(token)) return closeSelf();
    if (token === "/") {
      this.isFiltering = true;
      return;
    }
    if (token in ROW_MOVES) this.window.scrollBy(ROW_MOVES[token]);
    if (token in PAGE_MOVES) this.window.scrollByPages(PAGE_MOVES[token]);
  }

  // Esc drops the filter; Enter keeps it and goes back to scrolling.
  filterKey(token) {
    if (token === "escape") {
      this.isFiltering = false;
      this.query = "";
      return;
    }
    if (token === "enter") {
      this.isFiltering = false;
      return;
    }

    const typed = typeInto(this.query, token);
    if (typed === null) return;
    this.query = typed;
    this.window.scrollToTop();
  }

  render() {
    const rows = keybindRows(this.query.toLowerCase());
    const shown = this.window.visible(rows);
    const thumb = scrollThumb({
      topRow: this.window.topRow,
      capacity: this.window.capacity(),
      total: rows.length,
    });
    const isThumbAt = (index) => thumb !== null && index >= thumb.start && index < thumb.end;
    const list = this.window.list({
      id: "tui-keybinds-list",
      rows: shown.map((row, index) => keybindRow({ row, hasThumb: isThumbAt(index) })),
      emptyText: EMPTY,
    });

    const hasQuery = this.query !== "";
    const search = searchLine({
      text: hasQuery || this.isFiltering ? this.query : PLACEHOLDER,
      isPlaceholder: !hasQuery && !this.isFiltering,
      isEditing: this.isFiltering,
    });

    const body = v_flex()
      .size_full()
      .child(search)
      .child(separator())
      .child(list)
      .child(hintLine(HINTS));

    return v_flex()
      .id("tui-keybinds")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.handleKey(e, cx))
      .size_full()
      .child(dialogFrame({ title: TITLE, badge: CLOSE_BADGE, body }));
  }
}

// A section heading, a key with what it does, or a blank row; the scrollbar's
// thumb on the right where it covers the row.
function keybindRow({ row, hasThumb }) {
  const t = theme();
  const { line, charWidth } = cellMetrics();
  const keys = div()
    .w(KEY_COLUMN_CHARS * charWidth)
    .flex_none()
    .truncate()
    .font_bold()
    .text_color(t.ansi5)
    .child(row.keys ?? "");
  const labelColor = row.isDestructive ? t[DESTRUCTIVE_COLOR] : t.foreground;
  const label = div().flex_1().truncate().text_color(labelColor).child(row.label ?? "");
  const content = row.section
    ? div().flex_1().child(sectionHeading({ text: row.section }))
    : h_flex().flex_1().min_w(0).child(keys).child(label);
  const scrollbar = div().w(charWidth).flex_none().text_color(t.dim).child(hasThumb ? SCROLL_THUMB : "");

  return h_flex().h(line).flex_none().items_center().child(content).child(scrollbar);
}

// The prefix key, then every action, under section headings with a blank row
// between sections; bindings that miss the filter are left out. The table is
// in section order, so a heading starts wherever the section changes.
function keybindRows(query) {
  const prefixBinding = { section: PREFIX_SECTIONS.global, keys: keyLabel(prefixKey() ?? ""), label: PREFIX_LABEL };
  const kept = [prefixBinding, ...ACTION_BINDINGS]
    .filter((binding) => `${binding.keys} ${binding.label}`.toLowerCase().includes(query));

  const rows = [];
  let section = null;
  for (const binding of kept) {
    if (binding.section !== section) {
      if (rows.length) rows.push({});
      rows.push({ section: binding.section });
      section = binding.section;
    }
    rows.push({
      keys: binding.keys,
      label: binding.label,
      isDestructive: binding.isDestructive,
    });
  }
  return rows;
}

// The visible rows the scrollbar's thumb covers, or null when all rows fit.
function scrollThumb({ topRow, capacity, total }) {
  if (total <= capacity) return null;

  const size = Math.max(1, Math.round((capacity * capacity) / total));
  const start = Math.min(capacity - size, Math.round((topRow / total) * capacity));
  return { start, end: start + size };
}
