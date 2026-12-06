// Claude Code's mascot as grid data, after the official sprite (12×8, plus a
// row above for the cap): every shape a rectangle of grid pixels,
// [x, y, width, height], and the frames of each pose that moves frame by
// frame. icons/clawd.js draws them.

export const GRID_COLUMNS = 12;
export const GRID_ROWS = 9;

// Standing: a head with two eyes, arms out on both sides, then four legs.
export const HEAD = [2, 1, 8, 2];
export const ARMS = [0, 3, 12, 2];
export const LOWER_BODY = [2, 5, 8, 2];
export const LEGS = [[2, 7, 1, 2], [4, 7, 1, 2], [7, 7, 1, 2], [9, 7, 1, 2]];
export const EYES = [[3, 2, 1, 1], [8, 2, 1, 1]];
// Asleep, its eyes are closed: half-height slits a row lower than open eyes,
// so they sit clear of the nightcap's brim.
export const CLOSED_EYES = [[3, 3, 1, 0.5], [8, 3, 1, 0.5]];
// Happy, its eyes squint: half-height slits at the top of each eye.
export const HAPPY_EYES = [[3, 2, 1, 0.5], [8, 2, 1, 0.5]];

// Its arms out at its sides, or up on the head's corners as in the official
// sprite's arms-up frame; raised, they poke one grid row above the grid.
const TORSO = [2, 3, 8, 2];
const RAISED_ARMS = [[2, -1, 2, 2], [8, -1, 2, 2]];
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

// Asleep, a nightcap: a white brim over its brow, the cap drooping to the
// right and a pom-pom hanging off its tip.
export const NIGHTCAP_BRIM = [2, 1, 8, 1];
export const NIGHTCAP = [[3, 0, 6, 1], [9, 0, 2, 1]];
export const NIGHTCAP_POM = [11, 1, 1, 1];

// Typing: crouched and turned to its left, so both eyes sit toward that side
// and its far side is in shadow. One arm bobs in front while the other hand
// taps the laptop, whose lid and base sit left of the body's grid.
export const TURNED_BODY = [2, 2, 8, 5];
export const TURNED_SHADE = [9, 2, 1, 5];
export const TURNED_EYES = [[2, 3, 1, 1], [6, 3, 1, 1]];
export const LAPTOP = [[-3, 6, 1, 1], [-2, 7, 1, 1], [-1, 8, 2, 1]];
export const LAPTOP_COLUMNS = 3;
const ARM_LOW = [0, 5, 2, 2];
const ARM_HIGH = [0, 4, 2, 2];
const ARM_STRETCHED = [0, 4, 2, 3];
const HAND_ON_KEYS = [0, 7, 2, 1];
// Claude Code's typing loop, frame by frame: its arm and, when down, the hand.
// A frame held twice is the same array, so the clock sees nothing change.
const ARM_DOWN = [ARM_LOW];
const ARM_REACHING = [ARM_HIGH, HAND_ON_KEYS];
const ARM_STRETCHING = [ARM_STRETCHED, HAND_ON_KEYS];
export const TYPING_FRAMES = [ARM_DOWN, ARM_REACHING, ARM_STRETCHING, ARM_STRETCHING];

// The floating "z": a few grid pixels high, rising from beside the pom-pom.
export const SNORE_TEXT_ROWS = 4;
export const SNORE_COLUMN = 13;
export const SNORE_LOW_ROW = -1;
export const SNORE_HIGH_ROW = -3;
export const SLEEP_RIGHT_COLUMNS = 3;
// The pulsing "?" while waving: a grid column right of the body.
export const QUESTION_TEXT_ROWS = 6;
export const QUESTION_COLUMN = GRID_COLUMNS + 1;
export const QUESTION_ROW = 1;
export const WAVE_RIGHT_COLUMNS = 5;
