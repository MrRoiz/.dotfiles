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
// that side and its far side is in shadow. One arm bobs in front while the
// other hand taps the laptop, whose lid and base sit left of the body's grid.
export const TURNED_BODY = [2, 2, 12, 7];
export const TURNED_SHADE = [13, 2, 1, 7];
export const TURNED_EYES = [[3, 4, 1, 2], [9, 4, 1, 2]];
export const LAPTOP = [[-3, 8, 1, 1], [-2, 9, 1, 1], [-1, 10, 2, 1]];
const ARM_LOW = [0, 7, 2, 2];
const ARM_HIGH = [0, 6, 2, 2];
const ARM_STRETCHED = [0, 6, 2, 3];
const HAND_ON_KEYS = [0, 9, 2, 1];
// Claude Code's typing loop, frame by frame: its arm and, when down, the hand.
// A frame held twice is the same array, so the clock sees nothing change.
const ARM_DOWN = [ARM_LOW];
const ARM_REACHING = [ARM_HIGH, HAND_ON_KEYS];
const ARM_STRETCHING = [ARM_STRETCHED, HAND_ON_KEYS];
export const TYPING_FRAMES = [ARM_DOWN, ARM_REACHING, ARM_STRETCHING, ARM_STRETCHING];
