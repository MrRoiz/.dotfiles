// Pattern: Strategy — POSES gives each agent status its own way to draw the
// mascot, after Claude Code's own animation: working, it types on a small
// laptop; waiting for you, it wags both arms over its head; done,
// it leaps with happy eyes; any other status, idle included, it stands and
// blinks. It moves from one to the next as transitions.js says, played by
// icons/acting.js.
// Extend: add an entry to POSES, its sprite `frames`, `frameMs` and
// `parts(drawing, frame)`, and its moves to TRANSITIONS. Every pose keeps the
// body in the middle of the same room, so anything it reaches out to must
// fit within sprite.SIDE_COLUMNS of the body.
//
// The shapes live in sprite.js, each grid pixel a whole number of screen
// pixels so it stays crisp. A sprite's view re-renders on each frame (see
// startSpriteClock in icons/program-icon.js). Blinks are frames too: a native
// loop redraws the window all the time, even while the eyes are open.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme } from "herdr";
import { Acting } from "../acting.js";
import { gridRect, SPRITE_FRAME_MS } from "../pixel-art.js";
import * as sprite from "./sprite.js";
import { TRANSITIONS } from "./transitions.js";

// The logo's own color (icons/claude.svg), not a theme color.
const CLAWD_COLOR = "#D97757";
const SLOW_FRAME_MS = SPRITE_FRAME_MS * 3;
const SHADE_OPACITY = 0.3;
// The theme color of each ink in transitions.js but the body's and its shade's.
const INKS = { hole: "background", laptop: "muted", cheer: "done" };
const RESTING_POSE = "idle";

const POSES = {
  working: {
    frames: sprite.TYPING_LOOP,
    frameMs: SLOW_FRAME_MS,
    parts: typingParts,
  },
  blocked: {
    frames: sprite.WAVE_FRAMES,
    frameMs: SPRITE_FRAME_MS,
    endsAtRest: true,
    parts: openEyedParts,
  },
  done: {
    frames: sprite.CELEBRATE_FRAMES,
    frameMs: SPRITE_FRAME_MS,
    endsAtRest: true,
    parts: celebratingParts,
  },
  [RESTING_POSE]: {
    frames: sprite.IDLE_FRAMES,
    frameMs: SLOW_FRAME_MS,
    parts: openEyedParts,
  },
};

// What each mascot is doing, by its key, so it acts the same in every view.
const actings = new Map();

// The frame each of these mascots, { status, key }, is on now. They are all
// there are: any other is forgotten.
export function spriteFrames(mascots) {
  const keys = new Set(mascots.map(({ key }) => key));
  for (const key of actings.keys()) {
    if (!keys.has(key)) actings.delete(key);
  }

  return mascots.map((mascot) => act(mascot).frame);
}

// Moves a mascot on toward its status's pose: the frame it is on, and how the
// clip it plays is drawn.
function act({ status, key }) {
  if (!actings.has(key)) {
    actings.set(key, new Acting({ poses: POSES, transitions: TRANSITIONS }));
  }
  const acting = actings.get(key);
  const frame = acting.frameFor(status in POSES ? status : RESTING_POSE);

  return { frame, parts: acting.clip.parts ?? movingParts };
}

// The mascot's width at `size`, the same in every pose: a column that wide
// holds it without the things beside it moving.
export function clawdWidth(size) {
  return roomColumns() * gridScale(size);
}

// `key` names this mascot: the same in every view that shows it, and no other's.
export function clawdIcon({ status, size, key }) {
  return new ClawdDrawing({ status, size, key }).render();
}

// One mascot at one size.
class ClawdDrawing {
  constructor({ status, size, key }) {
    this.t = theme();
    this.size = size;
    this.scale = gridScale(size);
    this.key = key;
    this.status = status;
  }

  // The grid, centered in room on both sides for what a pose reaches out to.
  render() {
    const { status, key, scale } = this;
    const { frame, parts } = act({ status, key });
    const figure = div()
      .relative()
      .flex_none()
      .w(sprite.GRID_COLUMNS * scale)
      .h(sprite.GRID_ROWS * scale)
      .mx(sprite.SIDE_COLUMNS * scale)
      .children(parts(this, frame));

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

  inked({ shape, ink }) {
    if (ink === "body") return this.body(shape);
    if (ink === "shade") return this.shade(shape);
    return this.rect(shape, this.t[INKS[ink]]);
  }

  // Open eyes, none while it blinks.
  eyes(parts, { isBlinking = false }) {
    if (isBlinking) return [];
    return parts.map((part) => this.rect(part, this.t.background));
  }

  rect(shape, color) {
    return gridRect({ shape, scale: this.scale, color });
  }
}

// Turned to the laptop, the frame's arms tapping the keys in turn.
function typingParts(drawing, frame) {
  const { nearArm, farArm } = frame;
  const laptop = sprite.LAPTOP.map((part) => drawing.rect(part, drawing.t.muted));
  return [
    drawing.body(sprite.TURNED_BODY),
    ...sprite.TURNED_LEGS.map((part) => drawing.body(part)),
    ...sprite.TURNED_SHADES.map((part) => drawing.shade(part)),
    ...drawing.eyes(sprite.TURNED_EYES, frame),
    drawing.body(farArm),
    drawing.shade(farArm),
    drawing.body(nearArm),
    ...laptop,
  ];
}

// On its way from one pose to the next.
function movingParts(drawing, frame) {
  return frame.map((part) => drawing.inked(part));
}

// Facing you, its eyes open but for a blink.
function openEyedParts(drawing, frame) {
  const eyes = sprite.lifted(sprite.EYES, frame.liftRows);
  return [...standingBody(drawing, frame), ...drawing.eyes(eyes, frame)];
}

function celebratingParts(drawing, frame) {
  const eyes = sprite.lifted(sprite.HAPPY_EYES, frame.liftRows);
  return [
    ...standingBody(drawing, frame),
    ...eyes.map((part) => drawing.rect(part, drawing.t.background)),
  ];
}

// The frame's arms and legs with the rest of the body, all lifted off the
// ground or sunk into a crouch.
function standingBody(drawing, frame) {
  return sprite.standingShapes(frame).map((part) => drawing.body(part));
}

// The grid's columns with the room on both sides of it.
function roomColumns() {
  return sprite.GRID_COLUMNS + 2 * sprite.SIDE_COLUMNS;
}

// Screen pixels per grid pixel: a whole number, so every edge stays sharp.
function gridScale(size) {
  return Math.max(1, Math.floor(size / sprite.GRID_ROWS));
}
