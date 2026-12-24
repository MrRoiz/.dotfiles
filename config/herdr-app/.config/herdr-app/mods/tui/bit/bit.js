// Bit, the sidebar's mascot, in the room left under the spaces: a view of its
// own, so that its frames redraw it and not the whole sidebar. It acts out
// the most urgent state among all agents (mood.js), moving from one to the next
// (icons/acting.js), over a bar that says which space it is about and counts
// the rest. A click makes it react (reactions.js) and goes to the agent that
// waits for you, if any; many quick clicks set off a show (outbursts/). It
// shrinks with the room it has and hides when there is too little, or no agent
// to tell of.
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run, settings, theme } from "herdr";
import { cellMetrics, statusColor, statusSymbol, BORDER_PX, ROW_PADDING_PX } from "../cells.js";
import { onClick } from "../clicks.js";
import { Acting } from "../icons/acting.js";
import { QUICK_FRAME_MS, gridRect, startSpriteClock } from "../icons/pixel-art.js";
import { STAGE_COLUMNS, STAGE_ROWS } from "./body.js";
import { ClickStreak } from "./click-streak.js";
import { currentMood, nextWaiting } from "./mood.js";
import { dashToMiddle } from "./motion.js";
import { OUTBURSTS } from "./outbursts/outbursts.js";
import { POSES, panicking } from "./poses.js";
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
// Where Bit points to show you the name in the bar: a few letters into it.
const NAME_AIM_PX = BAR_INSET_PX + 27;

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

export class Bit extends View {
  init(_given, cx) {
    this.room = { width: 0, height: 0 };
    this.acting = new Acting({ poses: POSES, transitions: TRANSITIONS });
    this.clicks = new ClickStreak();
    // The clip of the last outburst, to tell it from a small reaction.
    this.outburst = null;
    startSpriteClock(cx, () => this.spriteFrames());
  }

  // The frame Bit is on now, for its clock; none while it is hidden.
  spriteFrames() {
    if (!this.scale()) return [];
    return [this.acting.frameFor(currentMood().pose)];
  }

  // Fills the room it is given, and draws over it so that Bit's own size never
  // changes the room.
  render() {
    const scale = this.scale();
    return div()
      .id("bit-room")
      .relative()
      .size_full()
      .overflow_hidden()
      .on_size_change((size, cx) => {
        const { zoom } = settings();
        this.room = { width: size.width / zoom, height: size.height / zoom };
        this.acting.redraw("panicking", panicking(this.roomColumns()));
        cx.notify();
      })
      .when(scale > 0, (el) => el.child(this.scene(scale)));
  }

  // The scale Bit is drawn at, or 0, which hides it, when the room is too small for
  // it or there are no agents.
  scale() {
    const fitting = this.fittingScale();
    const isShown = agents().length > 0 && fitting >= MIN_SCALE;
    return isShown ? fitting : 0;
  }

  // The largest scale the room has space for, even when too small to draw.
  fittingScale() {
    const fitting = Math.floor(Math.min(
      this.room.width / STAGE_COLUMNS,
      (this.room.height - BAR_HEIGHT_PX) / STAGE_ROWS,
    ));
    return Math.min(fitting, MAX_SCALE);
  }

  // Where the room's walls and the agent's name in the bar are, in columns of the
  // stage, which sits in the middle of the room.
  roomColumns() {
    const scale = Math.max(this.fittingScale(), MIN_SCALE);
    const columnCount = Math.floor(this.room.width / scale);
    const left = Math.ceil((STAGE_COLUMNS - columnCount) / 2);
    const right = STAGE_COLUMNS - left;
    const nameX = left + Math.round(NAME_AIM_PX / scale);
    return { left, right, nameX };
  }

  // Bit can be anywhere in the room, over the bar; a click counts all along the
  // floor it stands on.
  scene(scale) {
    const mood = currentMood();
    const id = "bit";
    const floor = v_flex()
      .id(id)
      .absolute()
      .left(0)
      .right(0)
      .bottom(0)
      .h(STAGE_ROWS * scale + BAR_HEIGHT_PX)
      .justify_end()
      .child(moodBar(mood))
      .cursor_pointer();

    return div()
      .size_full()
      .child(stage({ frame: this.acting.frameFor(mood.pose), scale }))
      .child(onClick(floor, { id, handler: () => this.answerClick() }));
  }

  // A click gets a small reaction, unless Bit is busy with one. Clicks that go on
  // and on set off the outburst instead, and stop switching agents.
  answerClick() {
    this.clicks.add();
    if (this.clicks.isPestering()) {
      this.burstOut();
      return;
    }

    const { waiting } = currentMood();
    if (this.acting.isLooping()) this.play(REACTIONS);
    if (waiting.length) run("agent.focus", { terminal: nextWaiting(waiting).address });
  }

  burstOut() {
    const isBurstingOut = this.acting.isReacting() && this.acting.clip === this.outburst;
    if (!isBurstingOut) this.outburst = this.play(OUTBURSTS);
  }

  // Plays what `repertoire` has for the pose Bit is in, from the middle of the
  // room, and returns the clip.
  play(repertoire) {
    const { acting } = this;
    const show = repertoire[acting.pose](this.roomColumns());
    const clip = { frames: [...dashToMiddle(acting.frame()), ...show], frameMs: QUICK_FRAME_MS };
    acting.react(clip);
    return clip;
  }
}

// The frame over the bar, in the middle of the room and cut off at the floor.
function stage({ frame, scale }) {
  const t = theme();
  const drawing = div()
    .relative()
    .flex_none()
    .w(STAGE_COLUMNS * scale)
    .h(STAGE_ROWS * scale)
    .children(frame.map(({ shape, ink }) => (
      gridRect({ shape, scale, color: t[INKS[ink]] }).opacity(INK_OPACITY[ink] ?? 1)
    )));

  return h_flex()
    .absolute()
    .left(0)
    .right(0)
    .top(0)
    .bottom(BAR_HEIGHT_PX)
    .overflow_hidden()
    .items_end()
    .justify_center()
    .child(drawing);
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
