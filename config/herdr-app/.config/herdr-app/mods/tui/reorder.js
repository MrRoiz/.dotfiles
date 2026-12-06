// Drag-and-drop ordering of one list (the tab bar's tabs, the sidebar's
// spaces): press an item, drag it a few pixels and drop it in the gap marked
// on the side of the item under the pointer. The view that draws the list
// keeps one Reorder across renders and passes its list and items through it.
import { div } from "gpui-kit";
import { theme } from "herdr";
import { ACCENT_BAR_PX } from "./cells.js";

// How far the pointer moves before a press becomes a drag, so a click stays a
// click.
const DRAG_THRESHOLD_PX = 4;
const DRAGGED_OPACITY = 0.5;

export class Reorder {
  // `axis` is "x" for a row of items, "y" for a column. `move({ id, index })`
  // puts the dropped item at `index`, counted from 1.
  constructor({ axis, move }) {
    this.axis = axis;
    this.move = move;
    // The item pressed ({ id, index, start }), until the button is released.
    this.pressed = null;
    this.isDragging = false;
    // The item under the pointer during a drag ({ index, isAfter }), or null
    // while the pointer is off the list.
    this.target = null;
  }

  // The list's element: it follows the pointer anywhere in the window and
  // drops the item on release.
  list(element) {
    return element
      .on_window_mouse_move((e, cx) => this.follow(e, cx))
      .on_window_mouse_up("left", (_e, cx) => this.drop(cx))
      .on_hover((isHovered, cx) => this.hoverList(isHovered, cx))
      .when(this.isDragging, (el) => el.cursor_grabbing());
  }

  // The element of the item at `index` (from 0), identified by `id`: pressing
  // it can start a drag, it is dimmed while dragged and marks the gap the
  // dragged item would drop into.
  item(element, { id, index }) {
    const isDragged = this.isDragging && this.pressed.id === id;
    const markerSide = this.markerSide(index);

    return element
      .relative()
      .on_mouse_down("left", (e) => this.press({ id, index, start: e.position }))
      .on_mouse_move((e, cx) => this.hoverItem({ index, event: e, cx }))
      .when(isDragged, (el) => el.opacity(DRAGGED_OPACITY))
      .when(markerSide !== null, (el) => el.child(this.marker(markerSide)));
  }

  press(pressed) {
    this.pressed = pressed;
  }

  // Turns a press into a drag once the pointer has moved far enough. A move
  // with no button held means the release went unseen: the drag ends.
  follow(event, cx) {
    if (!this.pressed) return;
    if (!event.pressed_button) return this.drop(cx);
    if (this.isDragging) return;

    const dx = event.position.x - this.pressed.start.x;
    const dy = event.position.y - this.pressed.start.y;
    const hasMovedEnough = Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX;
    if (!hasMovedEnough) return;

    this.isDragging = true;
    cx.notify();
  }

  // Aims at the side of the hovered item the pointer is on.
  hoverItem({ index, event, cx }) {
    if (!this.isDragging) return;

    const { local_position: local, bounds } = event;
    const isAfter = this.axis === "x"
      ? local.x > bounds.width / 2
      : local.y > bounds.height / 2;
    const isSameTarget = this.target?.index === index && this.target?.isAfter === isAfter;
    if (isSameTarget) return;

    this.target = { index, isAfter };
    cx.notify();
  }

  // Off the list, a release drops nothing.
  hoverList(isHovered, cx) {
    if (isHovered || !this.target) return;

    this.target = null;
    cx.notify();
  }

  // Moves the dragged item to the marked gap, if that changes the order, and
  // forgets the press either way.
  drop(cx) {
    const wasDragging = this.isDragging;
    const destination = this.destination();
    if (destination !== null) this.move({ id: this.pressed.id, index: destination + 1 });

    this.pressed = null;
    this.isDragging = false;
    this.target = null;
    if (wasDragging) cx.notify();
  }

  // Where the dragged item lands (from 0), or null when nothing is aimed at or
  // it would land where it is.
  destination() {
    if (!this.isDragging || !this.target) return null;

    const from = this.pressed.index;
    const gap = this.target.index + (this.target.isAfter ? 1 : 0);
    // Taking the item out shifts every gap after it back by one.
    const to = gap > from ? gap - 1 : gap;
    return to === from ? null : to;
  }

  // "before" or "after" when the item at `index` marks the drop gap, else
  // null.
  markerSide(index) {
    const isMarked = this.target?.index === index && this.destination() !== null;
    if (!isMarked) return null;

    return this.target.isAfter ? "after" : "before";
  }

  // An accent bar along the item's edge on `side`.
  marker(side) {
    const bar = div().absolute().bg(theme().accent);
    const isAfter = side === "after";

    if (this.axis === "x") {
      const edge = bar.top(0).bottom(0).w(ACCENT_BAR_PX);
      return isAfter ? edge.right(0) : edge.left(0);
    }
    const edge = bar.left(0).right(0).h(ACCENT_BAR_PX);
    return isAfter ? edge.bottom(0) : edge.top(0);
  }
}
