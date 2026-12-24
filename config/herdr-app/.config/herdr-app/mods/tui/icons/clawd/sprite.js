// Claude Code's mascot as grid data, after the official sprite (16×10, plus
// an empty row above it): every shape a rectangle of grid pixels,
// [x, y, width, height], and the frames of each pose that moves frame by
// frame. clawd.js draws them.

export const GRID_COLUMNS = 16;
export const GRID_ROWS = 11;
// The room kept on each side of the body, so it sits centered in every pose:
// as wide as the laptop it types on.
export const SIDE_COLUMNS = 3;

// Standing: a tall head with two tall eyes, arms out low on both sides, then
// two pairs of legs.
const HEAD = [2, 1, 12, 4];
const ARMS = [0, 5, 16, 2];
const LOWER_BODY = [2, 7, 12, 2];
export const LEGS = [[3, 9, 1, 2], [5, 9, 1, 2], [10, 9, 1, 2], [12, 9, 1, 2]];
export const EYES = [[4, 3, 1, 2], [11, 3, 1, 2]];
// Happy, its eyes squint into arches, "^^": each a pixel atop the open eye
// and one at either side below it.
export const HAPPY_EYES = [
  [4, 3, 1, 1], [3, 4, 1, 1], [5, 4, 1, 1],
  [11, 3, 1, 1], [10, 4, 1, 1], [12, 4, 1, 1],
];

// Its arms out at its sides, partway up beside the head, or up on the head's
// corners; raised, they poke one grid row above the grid.
const TORSO = [2, 5, 12, 2];
export const ARMS_OUT = [ARMS];
export const ARMS_HALFWAY = armsBeside(3);
export const ARMS_WIDE = armsBeside(0);
export const ARMS_UP = [TORSO, [2, -1, 2, 2], [12, -1, 2, 2]];

// A frame of a pose that moves its whole body: how far it is lifted, its arms
// and its legs. A frame held for a while is one object, so the clock sees
// nothing change.
const STAND = grounded(0, ARMS_OUT);
// The same with its eyes closed for a moment.
const BLINK = { ...STAND, isBlinking: true };
const HALF_CROUCH = grounded(-0.5, ARMS_OUT);
const CROUCH = grounded(-1, ARMS_OUT);

// Idle: it stands still and blinks every three and a half seconds or so.
const IDLE_STILL_FRAMES = 31;
export const IDLE_FRAMES = [...Array(IDLE_STILL_FRAMES).fill(STAND), BLINK];

// Waving: it dips, swings its arms up, wags them over its head three times,
// stretching up with each, then lowers them and rests, blinking once, before
// waving again.
const REACH = grounded(0.5, ARMS_UP);
const SPREAD = grounded(0, ARMS_WIDE);
const WAG = [REACH, REACH, REACH, REACH, SPREAD, SPREAD, SPREAD, SPREAD];
const WAVE_HALF_REST_FRAMES = 11;
const WAVE_REST = Array(WAVE_HALF_REST_FRAMES).fill(STAND);
export const WAVE_FRAMES = [
  HALF_CROUCH, HALF_CROUCH,
  grounded(0, ARMS_HALFWAY), SPREAD,
  ...WAG, ...WAG, ...WAG,
  grounded(0, ARMS_HALFWAY),
  HALF_CROUCH, HALF_CROUCH,
  ...WAVE_REST, BLINK, BLINK, BLINK, ...WAVE_REST,
];

// Celebrating: it crouches, leaps with its arms swinging up, hangs a moment at
// the top, lands into a crouch and bounces once lower, then stands still a
// while before leaping again. The rises follow a thrown body's arc: fast near
// the ground, slow at the top.
const LEAP = [
  airborne(1, ARMS_HALFWAY), airborne(2, ARMS_UP), airborne(2.5, ARMS_UP), airborne(3, ARMS_UP),
  airborne(3, ARMS_UP), airborne(2.5, ARMS_UP), airborne(2, ARMS_HALFWAY), airborne(1, ARMS_OUT),
];
const BOUNCE = [
  airborne(0.5, ARMS_OUT), airborne(1, ARMS_HALFWAY), airborne(1, ARMS_HALFWAY), airborne(0.5, ARMS_OUT),
];
const CELEBRATE_REST_FRAMES = 32;
export const CELEBRATE_FRAMES = [
  HALF_CROUCH, CROUCH, CROUCH, HALF_CROUCH,
  ...LEAP,
  HALF_CROUCH, CROUCH, HALF_CROUCH,
  ...BOUNCE,
  HALF_CROUCH,
  ...Array(CELEBRATE_REST_FRAMES).fill(STAND),
];

// The body `liftRows` off the ground.
export function airborne(liftRows, arms) {
  return { liftRows, arms, legs: LEGS };
}

// The body rises or sinks on legs longer or shorter by as much, so the feet
// stay on the ground.
export function grounded(liftRows, arms) {
  const legs = LEGS.map(([x, y, width, height]) => [x, y, width, height + liftRows]);
  return { liftRows, arms, legs };
}

// Every shape of the body in such a frame, eyes aside.
export function standingShapes({ liftRows, arms, legs }) {
  return lifted([HEAD, ...arms, LOWER_BODY, ...legs], liftRows);
}

export function lifted(shapes, rows) {
  return shapes.map(([x, y, width, height]) => [x, y - rows, width, height]);
}

function armsBeside(row) {
  return [TORSO, [0, row, 2, 2], [14, row, 2, 2]];
}

// Typing: crouched one row and turned to its left, so both eyes sit toward
// that side, one right on its edge, and its other side is in shadow down to
// the far leg. Its legs slant away from the laptop. Its arms take turns on the
// laptop, whose lid and base sit left of the body. Legs and laptop use half
// pixels to stay slim.
export const TURNED_BODY = [2, 2, 12, 7];
const FAR_LEG = [[12.5, 9, 1.5, 1], [13.5, 10, 1.5, 1]];
export const TURNED_LEGS = [
  [2, 9, 1.5, 1], [3, 10, 1.5, 1],
  [5, 9, 1.5, 1], [6, 10, 1.5, 1],
  [9.5, 9, 1.5, 1], [10.5, 10, 1.5, 1],
  ...FAR_LEG,
];
export const TURNED_SHADES = [[11, 2, 3, 7], ...FAR_LEG];
export const TURNED_EYES = [[2, 4, 1, 2], [8, 4, 1, 2]];
const LAPTOP_LID = [
  [-3, 7, 0.5, 1], [-2.5, 7.5, 0.5, 1], [-2, 8, 0.5, 1],
  [-1.5, 8.5, 0.5, 1], [-1, 9, 0.5, 1], [-0.5, 9.5, 0.5, 1],
];
const LAPTOP_BASE = [-0.5, 10, 2.5, 0.5];
export const LAPTOP = [...LAPTOP_LID, LAPTOP_BASE];
// Claude Code's typing loop, frame by frame. The far arm is in shadow, so the
// two read as separate arms where they touch.
// A frame held twice is the same object, so the clock sees nothing change.
const ARMS_LEVEL = { nearArm: [0, 6, 2, 2], farArm: [0, 8, 2, 1] };
const FAR_ARM_TAPS = { nearArm: [0, 5, 2, 2], farArm: [0, 8, 2, 2] };
const NEAR_ARM_TAPS = { nearArm: [0, 7, 2, 2], farArm: [0, 5, 2, 2] };
export const TYPING_FRAMES = [ARMS_LEVEL, FAR_ARM_TAPS, NEAR_ARM_TAPS, NEAR_ARM_TAPS];
// The same over and over, with a blink in the last round.
const ROUNDS_BEFORE_BLINK = 7;
export const TYPING_LOOP = [
  ...Array(ROUNDS_BEFORE_BLINK).fill(TYPING_FRAMES).flat(),
  { ...ARMS_LEVEL, isBlinking: true }, FAR_ARM_TAPS, NEAR_ARM_TAPS, NEAR_ARM_TAPS,
];
