// Pattern: Strategy — POSES gives each agent status its own way to draw the
// mascot, after Claude Code's own animation: working, it types on a small
// laptop; waiting for you, it wags both arms over its head; done,
// it leaps with happy eyes; any other status, idle included,
// RESTING, it stands and blinks.
// Extend: add an entry to POSES: its sprite `frames` and `frameMs` when it
// moves frame by frame, and `parts(drawing, frame)`. Every pose keeps the
// body in the middle of the same room, so anything it reaches out to must
// fit within sprite.SIDE_COLUMNS of the body.
//
// The shapes live in sprite.js, each grid pixel a whole number of screen
// pixels so it stays crisp. A sprite's view re-renders on each frame (see
// startSpriteClock in program-icon.js). Blinks are native loops. A loop only
// swings smoothly between two values, so a blink slides its eyelid into a
// clipped slot from far above: it is out of sight for most of the period and
// shows only near the end of the swing.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme } from "herdr";
import { TRANSPARENT } from "../cells.js";
import * as sprite from "./sprite.js";

// The logo's own color (icons/claude.svg), not a theme color.
const CLAWD_COLOR = "#D97757";
// The clock ticks every SPRITE_FRAME_MS; slower sprites hold a frame for
// several ticks.
export const SPRITE_FRAME_MS = 37;
const TYPING_FRAME_MS = SPRITE_FRAME_MS * 3;
const SHADE_OPACITY = 0.3;
const BLINK_PERIOD_MS = 3400;
// How many of its own heights a blink travels; the larger, the shorter it shows.
const BLINK_TRAVEL = 20;

const POSES = {
  working: {
    frames: sprite.TYPING_FRAMES,
    frameMs: TYPING_FRAME_MS,
    parts: typingParts,
  },
  blocked: {
    frames: sprite.WAVE_FRAMES,
    frameMs: SPRITE_FRAME_MS,
    parts: wavingParts,
  },
  done: {
    frames: sprite.CELEBRATE_FRAMES,
    frameMs: SPRITE_FRAME_MS,
    parts: celebratingParts,
  },
};
const RESTING = {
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

// The mascot's width at `size`, the same in every pose: a column that wide
// holds it without the things beside it moving.
export function clawdWidth(size) {
  return roomColumns() * gridScale(size);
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

  // The grid, centered in room on both sides for what a pose reaches out to.
  render() {
    const { pose, scale } = this;
    const frame = pose.frames ? currentFrame(pose) : null;
    const figure = div()
      .relative()
      .flex_none()
      .w(sprite.GRID_COLUMNS * scale)
      .h(sprite.GRID_ROWS * scale)
      .mx(sprite.SIDE_COLUMNS * scale)
      .children(pose.parts(this, frame));

    return h_flex()
      .flex_none()
      .h(this.size)
      .items_center()
      .child(figure);
  }

  body(part) {
    return this.rect(part, CLAWD_COLOR);
  }

  // Darkens a part already drawn, as in shadow.
  shade(part) {
    return this.rect(part, this.t.background).opacity(SHADE_OPACITY);
  }

  // Open eyes, each with an eyelid that blinks over it.
  eyes(parts) {
    return parts.flatMap((part, index) => [
      this.rect(part, this.t.background),
      this.blink(part, `blink-${index}`),
    ]);
  }

  id(part) {
    return `clawd-${this.key}-${part}`;
  }

  // Its edges snap to whole screen pixels, so half grid pixels stay sharp too.
  rect([x, y, width, height], color) {
    const left = Math.round(x * this.scale);
    const top = Math.round(y * this.scale);
    const right = Math.round((x + width) * this.scale);
    const bottom = Math.round((y + height) * this.scale);
    return div()
      .absolute()
      .left(left)
      .top(top)
      .w(right - left)
      .h(bottom - top)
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

// Turned to the laptop, the frame's arms tapping the keys in turn.
function typingParts(drawing, { nearArm, farArm }) {
  const laptop = sprite.LAPTOP.map((part) => drawing.rect(part, drawing.t.muted));
  return [
    drawing.body(sprite.TURNED_BODY),
    ...sprite.TURNED_LEGS.map((part) => drawing.body(part)),
    ...sprite.TURNED_SHADES.map((part) => drawing.shade(part)),
    ...drawing.eyes(sprite.TURNED_EYES),
    drawing.body(farArm),
    drawing.shade(farArm),
    drawing.body(nearArm),
    ...laptop,
  ];
}

function wavingParts(drawing, frame) {
  const eyes = lifted(sprite.EYES, frame.liftRows);
  return [...movingBody(drawing, frame), ...drawing.eyes(eyes)];
}

function celebratingParts(drawing, frame) {
  const eyes = lifted(sprite.HAPPY_EYES, frame.liftRows);
  return [
    ...movingBody(drawing, frame),
    ...eyes.map((part) => drawing.rect(part, drawing.t.background)),
  ];
}

// The frame's arms and legs with the rest of the body, all lifted off the
// ground or sunk into a crouch.
function movingBody(drawing, { liftRows, arms, legs }) {
  const shapes = [sprite.HEAD, ...arms, sprite.LOWER_BODY, ...legs];
  return lifted(shapes, liftRows).map((part) => drawing.body(part));
}

function lifted(parts, rows) {
  return parts.map(([x, y, width, height]) => [x, y - rows, width, height]);
}

function restingParts(drawing) {
  return [...standingParts(drawing), ...drawing.eyes(sprite.EYES)];
}

function standingParts(drawing) {
  const shapes = [sprite.HEAD, sprite.ARMS, sprite.LOWER_BODY, ...sprite.LEGS];
  return shapes.map((part) => drawing.body(part));
}

// The grid's columns with the room on both sides of it.
function roomColumns() {
  return sprite.GRID_COLUMNS + 2 * sprite.SIDE_COLUMNS;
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
