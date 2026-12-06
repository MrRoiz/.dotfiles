// Pattern: Strategy — POSES gives each agent status its own way to draw the
// mascot, after Claude Code's own animation: working, it types on a small
// laptop; waiting for you, it throws both arms up beside a pulsing "?"; done,
// it cheers and hops with happy eyes; idle, it sleeps in a nightcap under a
// rising "z"; any other status, RESTING, it stands and blinks.
// Extend: add an entry to POSES: its sprite `frames` and `frameMs` when it
// moves frame by frame, the grid columns it reaches past the body on each
// side, `parts(drawing, frame)` and, if it has one, `overlay(drawing)`.
//
// The shapes live in sprite.js, each grid pixel a whole number of screen
// pixels so it stays crisp. A sprite's view re-renders on each frame (see
// startSpriteClock in program-icon.js). Blinks, the "?" and the "z" are
// native loops. A loop only swings smoothly between two values, so a blink
// slides its eyelid into a clipped slot from far above: it is out of sight
// for most of the period and shows only near the end of the swing.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme } from "herdr";
import { TRANSPARENT } from "../cells.js";
import * as sprite from "./sprite.js";

// The logo's own color (icons/claude.svg), not a theme color.
const CLAWD_COLOR = "#D97757";
// The clock ticks every SPRITE_FRAME_MS; slower sprites hold a frame for
// several ticks.
export const SPRITE_FRAME_MS = 110;
const WAVE_FRAME_MS = SPRITE_FRAME_MS * 3;
const CELEBRATE_FRAME_MS = SPRITE_FRAME_MS * 2;
const TURNED_SHADE_OPACITY = 0.3;
const BLINK_PERIOD_MS = 3400;
// How many of its own heights a blink travels; the larger, the shorter it shows.
const BLINK_TRAVEL = 20;
const QUESTION_PULSE_MS = 1600;
const QUESTION_DIM_OPACITY = 0.35;
const SNORE = "z";
const SNORE_RISE_MS = 2100;

const POSES = {
  working: {
    frames: sprite.TYPING_FRAMES,
    frameMs: SPRITE_FRAME_MS,
    leftColumns: sprite.LAPTOP_COLUMNS,
    rightColumns: 0,
    parts: typingParts,
  },
  blocked: {
    frames: sprite.WAVE_FRAMES,
    frameMs: WAVE_FRAME_MS,
    leftColumns: 0,
    rightColumns: sprite.WAVE_RIGHT_COLUMNS,
    parts: wavingParts,
    overlay: (drawing) => drawing.question(),
  },
  done: {
    frames: sprite.CELEBRATE_FRAMES,
    frameMs: CELEBRATE_FRAME_MS,
    leftColumns: 0,
    rightColumns: 0,
    parts: celebratingParts,
  },
  idle: {
    leftColumns: 0,
    rightColumns: sprite.SLEEP_RIGHT_COLUMNS,
    parts: sleepingParts,
    overlay: (drawing) => drawing.snore(),
  },
};
const RESTING = {
  leftColumns: 0,
  rightColumns: 0,
  parts: restingParts,
};

// The frame a status's sprite is on now, or null when its pose does not move
// frame by frame. The same frame is the same object, so a clock can tell
// when the drawing changes.
export function spriteFrame(status) {
  const pose = POSES[status];
  if (!pose?.frames) return null;
  return currentFrame(pose);
}

// The widest the mascot gets at `size`, over every pose: a column that wide
// holds it without the things beside it moving.
export function clawdWidth(size) {
  const scale = gridScale(size);
  const columns = [...Object.values(POSES), RESTING]
    .map((pose) => pose.leftColumns + sprite.GRID_COLUMNS + pose.rightColumns);
  return Math.max(...columns) * scale;
}

// `key` names this mascot uniquely in its view, so each moving part has its own id.
export function clawdIcon({ status, size, key }) {
  return new ClawdDrawing({ status, size, key }).render();
}

// One mascot at one size: its pose, scale and the ids of its moving parts.
class ClawdDrawing {
  constructor({ status, size, key }) {
    this.t = theme();
    this.size = size;
    this.scale = gridScale(size);
    this.key = key;
    this.pose = POSES[status] ?? RESTING;
  }

  // The grid, with room on each side for what the pose reaches out to.
  render() {
    const { pose, scale } = this;
    const frame = pose.frames ? currentFrame(pose) : null;
    const figure = div()
      .relative()
      .flex_none()
      .w(sprite.GRID_COLUMNS * scale)
      .h(sprite.GRID_ROWS * scale)
      .ml(pose.leftColumns * scale)
      .mr(pose.rightColumns * scale)
      .children(pose.parts(this, frame))
      .when(Boolean(pose.overlay), (el) => el.child(pose.overlay(this)));

    return h_flex()
      .flex_none()
      .h(this.size)
      .items_center()
      .child(figure);
  }

  body(part) {
    return this.rect(part, CLAWD_COLOR);
  }

  // Open eyes, each with an eyelid that blinks over it.
  eyes(parts) {
    return parts.flatMap((part, index) => [
      this.rect(part, this.t.background),
      this.blink(part, `blink-${index}`),
    ]);
  }

  question() {
    const place = {
      column: sprite.QUESTION_COLUMN,
      row: sprite.QUESTION_ROW,
      rows: sprite.QUESTION_TEXT_ROWS,
    };
    return this.floatingText({ text: "?", ...place })
      .id(this.id("question"))
      .font_bold()
      .text_color(this.t.blocked)
      .loop("opacity", { from: QUESTION_DIM_OPACITY, to: 1, period: QUESTION_PULSE_MS });
  }

  snore() {
    const rise = {
      from: sprite.SNORE_LOW_ROW * this.scale,
      to: sprite.SNORE_HIGH_ROW * this.scale,
      period: SNORE_RISE_MS,
    };
    const place = {
      column: sprite.SNORE_COLUMN,
      row: sprite.SNORE_LOW_ROW,
      rows: sprite.SNORE_TEXT_ROWS,
    };
    return this.floatingText({ text: SNORE, ...place })
      .id(this.id("snore"))
      .text_color(this.t.dim)
      .loop("top", rise);
  }

  // Text `rows` grid pixels high, placed on the grid.
  floatingText({ text, column, row, rows }) {
    return div()
      .absolute()
      .left(column * this.scale)
      .top(row * this.scale)
      .text_size(rows * this.scale)
      .child(text);
  }

  id(part) {
    return `clawd-${this.key}-${part}`;
  }

  rect([x, y, width, height], color) {
    return div()
      .absolute()
      .left(x * this.scale)
      .top(y * this.scale)
      .w(width * this.scale)
      .h(height * this.scale)
      .bg(color);
  }

  // An eyelid that drops over its eye for a moment each blink period.
  blink(part, name) {
    const height = part[3];
    const drop = {
      from: -BLINK_TRAVEL * height * this.scale,
      to: 0,
      period: BLINK_PERIOD_MS,
      easing: "linear",
    };
    const lid = div().id(this.id(name)).relative().size_full().bg(CLAWD_COLOR).loop("top", drop);
    return this.rect(part, TRANSPARENT).overflow_hidden().child(lid);
  }
}

// Turned to the laptop, the frame's arm bobbing over the keys.
function typingParts(drawing, limbs) {
  const t = drawing.t;
  const shade = drawing.rect(sprite.TURNED_SHADE, t.background).opacity(TURNED_SHADE_OPACITY);
  const laptop = sprite.LAPTOP.map((part) => drawing.rect(part, t.muted));
  return [
    drawing.body(sprite.TURNED_BODY),
    shade,
    ...sprite.LEGS.map((part) => drawing.body(part)),
    ...drawing.eyes(sprite.TURNED_EYES),
    ...limbs.map((part) => drawing.body(part)),
    ...laptop,
  ];
}

function wavingParts(drawing, arms) {
  const shapes = [sprite.HEAD, ...arms, sprite.LOWER_BODY, ...sprite.LEGS];
  return [...shapes.map((part) => drawing.body(part)), ...drawing.eyes(sprite.EYES)];
}

// The frame's arms, lifted off the ground when it hops.
function celebratingParts(drawing, { liftRows, arms }) {
  const lift = ([x, y, width, height]) => [x, y - liftRows, width, height];
  const shapes = [sprite.HEAD, ...arms, sprite.LOWER_BODY, ...sprite.LEGS];
  const body = shapes.map((part) => drawing.body(lift(part)));
  const eyes = sprite.HAPPY_EYES.map((part) => drawing.rect(lift(part), drawing.t.background));
  return [...body, ...eyes];
}

function restingParts(drawing) {
  return [...standingParts(drawing), ...drawing.eyes(sprite.EYES)];
}

function sleepingParts(drawing) {
  const t = drawing.t;
  const closedEyes = sprite.CLOSED_EYES.map((part) => drawing.rect(part, t.background));
  const cap = sprite.NIGHTCAP.map((part) => drawing.rect(part, t.accent));
  return [
    ...standingParts(drawing),
    ...closedEyes,
    drawing.rect(sprite.NIGHTCAP_BRIM, t.foreground),
    ...cap,
    drawing.rect(sprite.NIGHTCAP_POM, t.foreground),
  ];
}

function standingParts(drawing) {
  const shapes = [sprite.HEAD, sprite.ARMS, sprite.LOWER_BODY, ...sprite.LEGS];
  return shapes.map((part) => drawing.body(part));
}

// Screen pixels per grid pixel: a whole number, so every edge stays sharp.
function gridScale(size) {
  return Math.max(1, Math.floor(size / sprite.GRID_ROWS));
}

// The frame a pose's sprite is on now, from the clock all mascots share.
function currentFrame({ frames, frameMs }) {
  const index = Math.floor(Date.now() / frameMs) % frames.length;
  return frames[index];
}
