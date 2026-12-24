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
  SPARKS,
  STAGE_COLUMNS,
  TURNED_X,
  atLaptop,
  bit,
  crouched,
  facing,
  turned,
  yawning,
} from "./body.js";
import { PLEAS, pleading } from "./effects.js";

const STANDING = bit({ eyes: "open" });
const BLINKING = bit({ eyes: "shut" });

// The dots of the exclamation marks, the last to go and the first to show.
const [, DOT] = EXCLAMATION;
const [, LEFT_DOT, , RIGHT_DOT] = PLEAS;

const LAPTOP_MOVES = { enter: clip(openLaptop()), leave: clip(openLaptop().reverse()) };

// Poses with the same moves share a stance: Bit goes straight from one to the
// other.
export const TRANSITIONS = {
  jumping: { enter: clip(startle()), leave: clip(calmDown([DOT])) },
  panicking: { enter: clip(panic()), leave: clip(calmDown([LEFT_DOT, RIGHT_DOT])) },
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
  const stretched = bit({ height: BODY_HEIGHT + 1, eyes: "wide" });
  return [
    [...stretched, DOT],
    ...hold([...stretched, ...inked("alert", [[27, 0, 2, 6]]), DOT], 2),
    ...hold([...bit({ eyes: "wide" }), ...EXCLAMATION], 3),
  ];
}

// Its exclamation marks go, the dots last, and it blinks.
function calmDown(dots) {
  return [[...STANDING, ...dots], ...hold(STANDING, 2), ...hold(BLINKING, 2), ...hold(STANDING, 2)];
}

// Looks one way and the other, then leaps up in alarm.
function panic() {
  const looking = (isRightward) => facing({ isRightward, x: BODY_X, eyes: "wide" });
  return [
    STANDING,
    ...hold(looking(false), 2), ...hold(looking(true), 2),
    ...hold(crouched("open"), 2),
    pleading(3), ...hold(pleading(5), 2), pleading(3),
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
