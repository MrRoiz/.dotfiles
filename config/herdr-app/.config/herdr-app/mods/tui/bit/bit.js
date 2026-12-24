// Bit, the sidebar's mascot, in the room left under the spaces: it acts out
// the most urgent state among all agents (mood.js), moving from one to the next
// (icons/acting.js), over a bar that says which space it is about and counts
// the rest. A click makes it react (reactions.js) and goes to the agent that
// waits for you, if any. It shrinks with the room it has and hides when there is
// too little, or no agent to tell of.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run, settings, theme } from "herdr";
import { cellMetrics, statusColor, statusSymbol, BORDER_PX, ROW_PADDING_PX } from "../cells.js";
import { Acting } from "../icons/acting.js";
import { gridRect } from "../icons/pixel-art.js";
import { STAGE_COLUMNS, STAGE_ROWS } from "./body.js";
import { currentMood, nextWaiting } from "./mood.js";
import { POSES } from "./poses.js";
import { REACTIONS } from "./reactions.js";
import { TRANSITIONS } from "./transitions.js";

// Screen pixels per grid pixel.
const MIN_SCALE = 3;
const MAX_SCALE = 4;
// As high as the tab bar beside it ("tabs" in layouts/tui.json), so that their
// top borders make one line.
const BAR_HEIGHT_PX = 22;
// Where the content of the spaces' boxes starts, so that the bar lines up with it.
const BAR_INSET_PX = 2 * ROW_PADDING_PX + BORDER_PX;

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
    this.acting = new Acting({
      poses: POSES,
      transitions: TRANSITIONS,
      reactions: REACTIONS,
    });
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

    const fitting = Math.floor(Math.min(
      this.room.width / STAGE_COLUMNS,
      (this.room.height - BAR_HEIGHT_PX) / STAGE_ROWS,
    ));
    return fitting < MIN_SCALE ? 0 : Math.min(fitting, MAX_SCALE);
  }

  scene(scale) {
    const mood = currentMood();
    return v_flex()
      .id("bit")
      .absolute()
      .left(0)
      .right(0)
      .bottom(0)
      .items_center()
      .child(stage({ frame: this.acting.frameFor(mood.pose), scale }))
      .child(moodBar(mood))
      .cursor_pointer()
      .on_click(() => this.answerClick(mood));
  }

  answerClick({ waiting }) {
    this.acting.react();
    if (waiting.length) run("agent.focus", { terminal: nextWaiting(waiting).address });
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

// Which space it is about and what of it, then the count of the other agents,
// under the symbols their rows have.
function moodBar({ status, name, text, rest }) {
  const t = theme();
  const { charWidth } = cellMetrics();
  const headline = h_flex()
    .flex_1()
    .min_w(0)
    .gap(charWidth)
    .font_bold()
    .text_color(statusColor(status))
    .when(name !== null, (el) => el.child(div().min_w(0).truncate().child(name)))
    .child(div().flex_none().child(text));
  const counts = rest.map(({ status: other, count }) => (
    h_flex()
      .flex_none()
      .gap(charWidth)
      .child(statusSymbol(other))
      .child(div().text_color(t.muted).child(String(count)))
  ));

  return h_flex()
    .w_full()
    .h(BAR_HEIGHT_PX)
    .px(BAR_INSET_PX)
    .gap(2 * charWidth)
    .items_center()
    .border_t(BORDER_PX)
    .border_color(t.border)
    .child(headline)
    .children(counts);
}
