// How Bit gets into each pose and out of it again. Every `enter` starts from,
// and every `leave` ends in, the same plain stance, so any pose can follow any
// other.
import { QUICK_FRAME_MS, hold, inked, mirrored } from "../icons/pixel-art.js";
import {
  ARMS,
  BODY_HEIGHT,
  BODY_X,
  EXCLAMATION,
  LAPTOP,
  NEAR_GLASS,
  STAGE_COLUMNS,
  TURNED_X,
  atLaptop,
  bit,
  crouched,
  turned,
  yawning,
} from "./body.js";

const STANDING = bit({ eyes: "open" });
const BLINKING = bit({ eyes: "shut" });
const SPARKS = inked("cheer", [
  [6, 6, 1, 1], [8, 2, 1, 1], [4, 1, 1, 1],
  [25, 6, 1, 1], [23, 2, 1, 1], [27, 1, 1, 1],
]);

const LAPTOP_MOVES = { enter: clip(openLaptop()), leave: clip(openLaptop().reverse()) };

// Poses with the same moves share a stance: Bit goes straight from one to the
// other.
export const TRANSITIONS = {
  jumping: { enter: clip(startle()), leave: clip(calmDown()) },
  pressing: { enter: clip(comeCloser()), leave: clip(comeCloser().reverse()) },
  hopping: { enter: clip(cheer()), leave: clip(settle()) },
  typing: LAPTOP_MOVES,
  hurrying: LAPTOP_MOVES,
  scrambling: LAPTOP_MOVES,
  dozing: { enter: clip(nodOff()), leave: clip(wakeUp()) },
};

function clip(frames) {
  return { frames, frameMs: QUICK_FRAME_MS };
}

// Shoots up with huge eyes as the exclamation mark pops out.
function startle() {
  const [, dot] = EXCLAMATION;
  const stretched = bit({ height: BODY_HEIGHT + 1, eyes: "wide" });
  return [
    [...stretched, dot],
    ...hold([...stretched, ...inked("alert", [[27, 0, 2, 6]]), dot], 2),
    ...hold([...bit({ eyes: "wide" }), ...EXCLAMATION], 3),
  ];
}

function calmDown() {
  const [, dot] = EXCLAMATION;
  return [[...STANDING, dot], ...hold(STANDING, 2), ...hold(BLINKING, 2), ...hold(STANDING, 2)];
}

// Stomps up to the glass, growing with each step.
function comeCloser() {
  const step = (progress) => {
    const along = (from, to) => from + (to - from) * progress;
    const between = (from, to) => from.map((value, index) => along(value, to[index]));
    const [body, leftFoot, rightFoot, ...eyes] = STANDING.map(({ shape }) => shape);
    const [nearBody, ...nearEyes] = NEAR_GLASS.map(({ shape }) => shape);
    return [
      ...inked("body", [
        between(body, nearBody),
        between(leftFoot, [6, 18, 5, 0]),
        between(rightFoot, [21, 18, 5, 0]),
      ]),
      ...inked("hole", eyes.map((eye, index) => between(eye, nearEyes[index]))),
    ];
  };
  return [
    ...hold(STANDING, 2),
    ...hold(step(0.25), 2),
    ...hold(step(0.5), 2),
    ...hold(step(0.75), 2),
    ...hold(NEAR_GLASS, 3),
  ];
}

// Gathers itself, then one big leap with a full spin and sparks.
function cheer() {
  const leap = (rows, eyes = "happy") => bit({ lift: rows, feet: 2, eyes });
  const sideways = (rows) => turned({ x: BODY_X, lift: rows, feet: 2, eyes: "happy" });
  const spin = [
    sideways(7),
    [...leap(8, "hidden"), ...SPARKS],
    [...mirrored(sideways(8), STAGE_COLUMNS), ...SPARKS],
  ];
  const top = [...leap(8), ...SPARKS];
  return [
    ...hold(crouched("shut"), 4),
    leap(4), ...spin, ...hold(top, 3), leap(7), leap(4),
    ...hold(crouched("happy"), 2),
  ];
}

function settle() {
  return [...hold(bit({ eyes: "happy" }), 2), ...hold(BLINKING, 2), ...hold(STANDING, 2)];
}

// Turns to the side, pulls its laptop out from behind its back, sets it down
// and opens it.
function openLaptop() {
  const closedLaptop = (x, y) => inked("laptop", [[x, y, 5, 1]]);
  const watching = turned({ eyes: "focused" });
  const [hingeX, floorY] = LAPTOP.at(-1);
  const lidUp = inked("laptop", [[hingeX - 0.5, floorY - 5, 1, 5]]);

  return [
    ...hold(STANDING, 2),
    turned({ x: TURNED_X - 2, shadeWidth: 1.5, eyes: "atYou" }),
    turned({ x: TURNED_X - 1, shadeWidth: 2, eyes: "shut" }),
    ...hold(watching, 2),
    [...closedLaptop(12, 14), ...watching],
    ...hold([...closedLaptop(9, 14), ...watching], 2),
    ...hold([...turned({ eyes: "focused", dip: 0.5 }), ...closedLaptop(hingeX, floorY)], 2),
    [...watching, ...closedLaptop(hingeX, floorY), ...lidUp],
    ...hold(atLaptop({ eyes: "wide", arms: ARMS.level }), 4),
  ];
}

// Its eyes get heavy, it yawns, sits down and fights sleep once.
function nodOff() {
  const drowsy = bit({ eyes: "sleepy" });
  const sittingDrowsy = bit({ feet: 0, eyes: "sleepy" });
  const sittingShut = bit({ feet: 0, eyes: "shut" });
  return [
    ...hold(STANDING, 2),
    ...hold(drowsy, 4),
    ...hold(yawning(), 7),
    ...hold(drowsy, 2),
    ...hold(sittingDrowsy, 3),
    ...hold(sittingShut, 3),
    ...hold(sittingDrowsy, 3),
    ...hold(sittingShut, 2),
  ];
}

// One eye opens, then it jolts up onto its feet.
function wakeUp() {
  return [
    ...hold(bit({ feet: 0, eyes: "oneOpen" }), 4),
    ...hold(bit({ feet: 0, eyes: "wide" }), 2),
    ...hold(bit({ lift: 2, eyes: "wide" }), 2),
    crouched("open"),
    ...hold(STANDING, 2), BLINKING, ...hold(STANDING, 2),
  ];
}
