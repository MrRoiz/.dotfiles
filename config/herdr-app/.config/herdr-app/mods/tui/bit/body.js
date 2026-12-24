// Bit's drawing: one block, two big eyes and two feet, on one stage. Every
// shape is a rectangle of grid pixels, [x, y, width, height], with the ink it
// is drawn in (INKS in bit.js); a frame is the list of them. The loops in
// poses.js, the moves between them in transitions.js, the reactions to a click
// in reactions.js and to many in outbursts/ are made of these.
import { TURNED_BODY, TYPING_FRAMES } from "../icons/clawd/sprite.js";
import { inked, mirrored } from "../icons/pixel-art.js";

export const STAGE_COLUMNS = 32;
export const STAGE_ROWS = 18;

export const BODY_WIDTH = 10;
export const BODY_HEIGHT = 8;
const FOOT_HEIGHT = 1;
export const BODY_X = (STAGE_COLUMNS - BODY_WIDTH) / 2;

// Eyes by the body's top left corner.
const EYES = {
  open: [[2, 2, 2, 3], [6, 2, 2, 3]],
  wide: [[1.5, 1.5, 3, 4], [5.5, 1.5, 3, 4]],
  happy: [
    [2, 2, 1, 1], [1, 3, 1, 1], [3, 3, 1, 1],
    [7, 2, 1, 1], [6, 3, 1, 1], [8, 3, 1, 1],
  ],
  sleepy: [[1.5, 3.5, 2.5, 1.5], [6, 3.5, 2.5, 1.5]],
  shut: [[1, 4, 3, 1], [6, 4, 3, 1]],
  oneOpen: [[1, 4, 3, 1], [6, 3, 2, 2]],
  // Slanted down to the middle, in a glare.
  furious: [
    [1.25, 1.5, 1, 3.5], [2.25, 2.25, 1, 2.75], [3.25, 3, 1, 2],
    [7.75, 1.5, 1, 3.5], [6.75, 2.25, 1, 2.75], [5.75, 3, 1, 2],
  ],
  // Its back to you.
  hidden: [],
};

// Turned to its laptop, as Clawd does: Bit's body right of the middle, its far
// side in shadow, and both eyes toward the laptop. They stay off its edge, where
// eyes this big would break its outline.
export const TURNED_X = 14;
const SHADE_WIDTH = 3;
const TURNED_EYES = {
  focused: [[1, 2.5, 2, 2], [5, 2.5, 2, 2]],
  wide: [[1, 1, 2.5, 3.5], [4.5, 1, 2.5, 3.5]],
  atYou: [[1.5, 2, 2, 3], [5, 2, 2, 3]],
  shut: [[1, 3, 2.5, 1], [4.5, 3, 2.5, 1]],
  straining: [
    [1, 2, 1, 1], [2, 3, 1, 1], [1, 4, 1, 1],
    [6, 2, 1, 1], [5, 3, 1, 1], [6, 4, 1, 1],
  ],
  happy: [
    [2, 2, 1, 1], [1, 3, 1, 1], [3, 3, 1, 1],
    [6, 2, 1, 1], [5, 3, 1, 1], [7, 3, 1, 1],
  ],
};

// Clawd's own arms as it types, the far one in shadow, and the near one raised.
const [LEVEL, FAR_TAPS, NEAR_TAPS] = TYPING_FRAMES;
export const ARMS = {
  level: LEVEL,
  farTaps: FAR_TAPS,
  nearTaps: NEAR_TAPS,
  raised: { ...LEVEL, nearArm: [0, 3, 2, 2] },
};
export const LAPTOP = [
  [7.5, 11.5, 1, 1], [8, 12.5, 1, 1], [8.5, 13.5, 1, 1],
  [9, 14.5, 1, 1], [9.5, 15.5, 1, 1], [10, 16.5, 1, 0.5],
  [10, 17, 5, 1],
];

// Its mouth in a yawn, by the body's top left corner.
const YAWN = [4, 5.5, 2, 2];

export const EXCLAMATION = inked("alert", [[27, 1, 2, 5], [27, 7, 2, 2]]);
export const SPARKS = inked("cheer", [
  [6, 6, 1, 1], [8, 2, 1, 1], [4, 1, 1, 1],
  [25, 6, 1, 1], [23, 2, 1, 1], [27, 1, 1, 1],
]);

// Bit facing you, `lift` rows off the floor on feet `feet` rows long.
export function bit({
  lift = 0,
  width = BODY_WIDTH,
  height = BODY_HEIGHT,
  feet = FOOT_HEIGHT,
  eyes,
}) {
  const x = (STAGE_COLUMNS - width) / 2;
  const y = STAGE_ROWS - lift - feet - height;
  const footY = y + height;
  const footShapes = feet ? [[x + 1, footY, 2, feet], [x + width - 3, footY, 2, feet]] : [];
  const eyeShapes = EYES[eyes].map(([eyeX, eyeY, eyeWidth, eyeHeight]) => (
    [BODY_X + eyeX, y + eyeY, eyeWidth, eyeHeight]
  ));

  return [
    ...inked("body", [[x, y, width, height], ...footShapes]),
    ...inked("hole", eyeShapes),
  ];
}

export function crouched(eyes) {
  return bit({ width: BODY_WIDTH + 2, height: BODY_HEIGHT - 2, eyes });
}

// Bit stretched a row taller, eyes shut and mouth open.
export function yawning() {
  const height = BODY_HEIGHT + 1;
  const [mouthX, mouthY, width, mouthHeight] = YAWN;
  const top = STAGE_ROWS - FOOT_HEIGHT - height;
  return [
    ...bit({ height, eyes: "shut" }),
    ...inked("hole", [[BODY_X + mouthX, top + mouthY, width, mouthHeight]]),
  ];
}

// Bit turned to its left, as toward its laptop: `x` columns in, sunk `dip` rows
// into its feet or `lift` rows off the floor on feet `feet` rows long,
// `shadeWidth` columns of its far side in shadow.
export function turned({
  x = TURNED_X,
  shadeWidth = SHADE_WIDTH,
  eyes,
  dip = 0,
  lift = 0,
  feet = FOOT_HEIGHT,
}) {
  const height = BODY_HEIGHT - dip;
  const footY = STAGE_ROWS - lift - feet;
  const y = footY - height;
  const nearFoot = [x + 1, footY, 2, feet];
  const farFoot = [x + BODY_WIDTH - 3, footY, 2, feet];
  const shadeX = x + BODY_WIDTH - shadeWidth;
  const eyeShapes = TURNED_EYES[eyes].map(([eyeX, eyeY, width, eyeHeight]) => (
    [x + eyeX, y + eyeY, width, eyeHeight]
  ));

  return [
    ...inked("body", [[x, y, BODY_WIDTH, height], nearFoot, farFoot]),
    ...inked("shade", [[shadeX, y, shadeWidth, height], [shadeX, footY, shadeWidth - 1, feet]]),
    ...inked("hole", eyeShapes),
  ];
}

// Bit turned to either side: `turned`, or the other way round when `isRightward`,
// with `x` still its left edge.
export function facing({ isRightward, x, ...pose }) {
  if (!isRightward) return turned({ x, ...pose });

  const mirroredX = STAGE_COLUMNS - BODY_WIDTH - x;
  return mirrored(turned({ x: mirroredX, ...pose }), STAGE_COLUMNS);
}

// Bit facing you with its laptop closed in front of it.
export function holdingLaptop({ eyes, lift = 0, feet = FOOT_HEIGHT }) {
  return [...bit({ lift, feet, eyes }), ...inked("laptop", [[13, 14 - lift, 6, 1.5]])];
}

// Bit at its open laptop, the laptop `laptopLift` rows off the floor.
export function atLaptop({ eyes, arms, dip = 0, laptopLift = 0 }) {
  const farArm = besideBody(arms.farArm);
  const nearArm = besideBody(arms.nearArm);
  const laptop = LAPTOP.map(([x, y, width, height]) => [x, y - laptopLift, width, height]);

  return [
    ...turned({ eyes, dip }),
    ...inked("body", [farArm]),
    ...inked("shade", [farArm]),
    ...inked("body", [nearArm]),
    ...inked("laptop", laptop),
  ];
}

// A shape beside Clawd's turned body, moved beside Bit's.
function besideBody([x, y, width, height]) {
  const [clawdX, clawdY] = TURNED_BODY;
  const bodyY = STAGE_ROWS - FOOT_HEIGHT - BODY_HEIGHT;
  return [x - clawdX + TURNED_X, y - clawdY + bodyY, width, height];
}
