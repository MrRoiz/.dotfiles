// Bit, the sidebar's mascot, in the room left under the spaces: it acts out
// the most urgent state among all agents (mood.js), moving from one to the next
// (icons/acting.js), over a line that says which space it is about and a count
// of the rest. A click goes to that agent. It shrinks with the room it has and
// hides when there is too little, or no agent to tell of.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run, settings, theme } from "herdr";
import { cellMetrics, statusColor, BORDER_PX, ROW_PADDING_PX } from "../cells.js";
import { Acting } from "../icons/acting.js";
import { gridRect } from "../icons/pixel-art.js";
import { STAGE_COLUMNS, STAGE_ROWS } from "./body.js";
import { currentMood, nextWaiting } from "./mood.js";
import { POSES } from "./poses.js";
import { TRANSITIONS } from "./transitions.js";

// Screen pixels per grid pixel.
const MIN_SCALE = 3;
const MAX_SCALE = 6;
const TEXT_LINES = 2;

// The theme color of each ink in the frames.
const INKS = {
  body: "foreground",
  hole: "background",
  alert: "blocked",
  cheer: "done",
  faint: "dim",
  laptop: "muted",
  sweat: "ansi6",
  shade: "background",
};

// How much of an ink covers what is under it; all of it unless listed.
const INK_OPACITY = { shade: 0.3 };

export class Bit {
  constructor() {
    this.room = { width: 0, height: 0 };
    this.acting = new Acting({ poses: POSES, transitions: TRANSITIONS });
  }

  // The frame Bit is on now, for the view's clock; none while it is hidden.
  spriteFrames() {
    if (!this.scale()) return [];
    return [this.acting.frameFor(currentMood().pose)];
  }

  // Fills the room left in the list, and draws over it so that Bit's own size
  // never changes the room.
  render() {
    const scale = this.scale();
    return div()
      .id("bit-room")
      .relative()
      .flex_1()
      .min_h_0()
      .overflow_hidden()
      .on_size_change((size, cx) => {
        const { zoom } = settings();
        this.room = { width: size.width / zoom, height: size.height / zoom };
        cx.notify();
      })
      .when(scale > 0, (el) => el.child(this.scene(scale)));
  }

  // The largest scale that fits the room, or 0, which hides Bit, when even the
  // smallest doesn't or there are no agents.
  scale() {
    if (!agents().length) return 0;

    const textHeight = TEXT_LINES * cellMetrics().line + 2 * ROW_PADDING_PX + BORDER_PX;
    const fitting = Math.floor(Math.min(
      this.room.width / STAGE_COLUMNS,
      (this.room.height - textHeight) / STAGE_ROWS,
    ));
    return fitting < MIN_SCALE ? 0 : Math.min(fitting, MAX_SCALE);
  }

  scene(scale) {
    const mood = currentMood();
    const { waiting } = mood;
    const scene = v_flex()
      .id("bit")
      .absolute()
      .left(0)
      .right(0)
      .bottom(0)
      .pb(ROW_PADDING_PX)
      .items_center()
      .child(stage({ frame: this.acting.frameFor(mood.pose), scale }))
      .child(div().w_full().h(BORDER_PX).mb(ROW_PADDING_PX).bg(theme().border))
      .children(moodText(mood));

    if (!waiting.length) return scene;
    return scene
      .cursor_pointer()
      .on_click(() => run("agent.focus", { terminal: nextWaiting(waiting).address }));
  }
}

function stage({ frame, scale }) {
  const t = theme();

  return div()
    .relative()
    .flex_none()
    .w(STAGE_COLUMNS * scale)
    .h(STAGE_ROWS * scale)
    .children(frame.map(({ shape, ink }) => (
      gridRect({ shape, scale, color: t[INKS[ink]] }).opacity(INK_OPACITY[ink] ?? 1)
    )));
}

// Which space it is about and what of it, then the count of the other agents.
function moodText({ status, name, text, rest }) {
  const { line, charWidth } = cellMetrics();
  const headline = h_flex()
    .max_w_full()
    .h(line)
    .px(ROW_PADDING_PX)
    .gap(charWidth)
    .font_bold()
    .text_color(statusColor(status))
    .when(name !== null, (el) => el.child(div().min_w(0).truncate().child(name)))
    .child(div().flex_none().child(text));
  const others = div()
    .max_w_full()
    .h(line)
    .px(ROW_PADDING_PX)
    .truncate()
    .text_color(theme().muted)
    .child(rest);
  return [headline, others];
}
