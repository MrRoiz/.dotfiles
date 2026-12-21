// Claude Code's mascot as grid data, after the official sprite (16×10, plus
// an empty row above it): every shape a rectangle of grid pixels,
// [x, y, width, height], and the frames of each pose that moves frame by
// frame. icons/clawd.js draws them.

export const GRID_COLUMNS = 16;
export const GRID_ROWS = 11;
// The room kept on each side of the body, so it sits centered in every pose:
// as wide as the laptop it types on.
export const SIDE_COLUMNS = 3;

// Standing: a tall head with two tall eyes, arms out low on both sides, then
// two pairs of legs.
export const HEAD = [2, 1, 12, 4];
export const ARMS = [0, 5, 16, 2];
export const LOWER_BODY = [2, 7, 12, 2];
export const LEGS = [[3, 9, 1, 2], [5, 9, 1, 2], [10, 9, 1, 2], [12, 9, 1, 2]];
export const EYES = [[4, 3, 1, 2], [11, 3, 1, 2]];
// Happy, its eyes squint into arches, "^^": each a pixel atop the open eye
// and one at either side below it.
export const HAPPY_EYES = [
  [4, 3, 1, 1], [3, 4, 1, 1], [5, 4, 1, 1],
  [11, 3, 1, 1], [10, 4, 1, 1], [12, 4, 1, 1],
];

// Its arms out at its sides, or up on the head's corners; raised, they poke
// one grid row above the grid.
const TORSO = [2, 5, 12, 2];
const RAISED_ARMS = [[2, -1, 2, 2], [12, -1, 2, 2]];
const ARMS_OUT = [ARMS];
const ARMS_UP = [TORSO, ...RAISED_ARMS];
// Waving: both arms go up and down.
export const WAVE_FRAMES = [ARMS_OUT, ARMS_UP];

// Celebrating: cheer with arms up, hop one grid row with arms out, twice,
// then stand still a while before cheering again.
const CHEER = { liftRows: 0, arms: ARMS_UP };
const HOP = { liftRows: 1, arms: ARMS_OUT };
const STAND = { liftRows: 0, arms: ARMS_OUT };
const CELEBRATE_REST_FRAMES = 8;
export const CELEBRATE_FRAMES = [CHEER, HOP, CHEER, HOP, ...Array(CELEBRATE_REST_FRAMES).fill(STAND)];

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
