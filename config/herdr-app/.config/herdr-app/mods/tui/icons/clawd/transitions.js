// How Clawd gets into each pose and out of it again. Every `enter` starts from,
// and every `leave` ends in, the same plain stance, so any pose can follow any
// other. A frame is a list of shapes with the ink each is drawn in (see
// clawd.js).
import { QUICK_FRAME_MS, hold, inked, mirrored } from "../pixel-art.js";
import {
  ARMS_HALFWAY,
  ARMS_OUT,
  ARMS_UP,
  ARMS_WIDE,
  EYES,
  GRID_COLUMNS,
  HAPPY_EYES,
  LAPTOP,
  LEGS,
  TURNED_BODY,
  TURNED_EYES,
  TURNED_LEGS,
  TURNED_SHADES,
  TYPING_FRAMES,
  airborne,
  grounded,
  lifted,
  standingShapes,
} from "./sprite.js";

const EYE_SHAPES = {
  open: EYES,
  happy: HAPPY_EYES,
  shut: [[3, 4, 3, 1], [10, 4, 3, 1]],
  sleepy: [[4, 4, 1, 1], [11, 4, 1, 1]],
  wide: [[4, 2, 1, 3], [11, 2, 1, 3]],
  aside: [[3, 3, 1, 2], [10, 3, 1, 2]],
  // Its back to you.
  hidden: [],
};

const STANDING = facing(grounded(0, ARMS_OUT), "open");
const BLINKING = facing(grounded(0, ARMS_OUT), "shut");
const SPARKS = inked("cheer", [
  [-2, -2, 1, 1], [-3, -5, 1, 1], [-3, 2, 1, 1],
  [17, -2, 1, 1], [18, -5, 1, 1], [18, 2, 1, 1],
]);

export const TRANSITIONS = {
  blocked: { enter: clip(startle()), leave: clip(calmDown()) },
  working: { enter: clip(openLaptop()), leave: clip(openLaptop().reverse()) },
  done: { enter: clip(cheer()), leave: clip(settle()) },
  idle: { enter: clip(breathe()), leave: clip(perkUp()) },
};

function clip(frames) {
  return { frames, frameMs: QUICK_FRAME_MS };
}

// Jumps in surprise, its arms flung out.
function startle() {
  const rising = facing(airborne(1, ARMS_HALFWAY), "wide");
  return [
    facing(grounded(0, ARMS_OUT), "wide"),
    rising,
    ...hold(facing(airborne(1.5, ARMS_WIDE), "wide"), 2),
    rising,
    facing(grounded(-1, ARMS_OUT), "open"),
    ...hold(facing(grounded(0, ARMS_OUT), "wide"), 3),
  ];
}

function calmDown() {
  return [...hold(STANDING, 2), ...hold(BLINKING, 2), ...hold(STANDING, 2)];
}

// Turns to the side, pulls its laptop out from behind its back, sets it down
// and opens it.
function openLaptop() {
  const [levelArms] = TYPING_FRAMES;
  const { nearArm } = levelArms;
  const [hingeX, floorY] = LAPTOP.at(-1);
  const base = LAPTOP.at(-1);
  const lidUp = [hingeX, floorY - 4.5, 0.5, 4.5];

  return [
    ...hold(facing(grounded(0, ARMS_OUT), "aside"), 2),
    facing(grounded(-0.5, ARMS_OUT), "aside"),
    halfTurned(),
    ...hold(turned({ nearArm }), 2),
    turned({ nearArm, behind: [[-0.5, 6.5, 4, 1]] }),
    ...hold(turned({ nearArm, behind: [[-2.5, 6.5, 4, 1]] }), 2),
    ...hold(turned({ nearArm: [0, 8, 2, 2], laptop: [[hingeX, floorY - 0.5, 2.5, 1]] }), 2),
    turned({ nearArm: [0, 7, 2, 2], laptop: [lidUp, base] }),
    ...hold(turned({ ...levelArms, laptop: LAPTOP }), 4),
  ];
}

// Gathers itself, then one leap with a full spin and sparks.
function cheer() {
  const rising = facing(airborne(1.5, ARMS_HALFWAY), "happy");
  const top = (eyes) => [...facing(airborne(3, ARMS_UP), eyes), ...SPARKS];
  return [
    ...hold(facing(grounded(-1, ARMS_OUT), "shut"), 3),
    rising,
    sideways(2.5),
    top("hidden"),
    [...mirrored(sideways(3), GRID_COLUMNS), ...SPARKS],
    ...hold(top("happy"), 2),
    rising,
    ...hold(facing(grounded(-1, ARMS_OUT), "happy"), 2),
    ...hold(facing(grounded(0, ARMS_OUT), "happy"), 2),
  ];
}

function settle() {
  return [
    ...hold(facing(grounded(0, ARMS_OUT), "happy"), 2),
    ...hold(BLINKING, 2),
    ...hold(STANDING, 2),
  ];
}

// One long breath, then its eyes open again.
function breathe() {
  return [
    ...hold(STANDING, 2),
    ...hold(facing(grounded(0.5, ARMS_OUT), "shut"), 3),
    ...hold(facing(grounded(-0.5, ARMS_OUT), "shut"), 4),
    ...hold(facing(grounded(-0.5, ARMS_OUT), "sleepy"), 2),
    ...hold(STANDING, 2),
  ];
}

function perkUp() {
  return [
    ...hold(BLINKING, 2),
    STANDING,
    ...hold(facing(grounded(0.5, ARMS_OUT), "wide"), 3),
    ...hold(STANDING, 2),
  ];
}

// Clawd facing you in a stance from sprite.js.
function facing(stance, eyes) {
  return [
    ...inked("body", standingShapes(stance)),
    ...inked("hole", lifted(EYE_SHAPES[eyes], stance.liftRows)),
  ];
}

// Partway to its laptop, only the edge of its far side showing.
function halfTurned() {
  return [
    ...inked("body", [TURNED_BODY, ...TURNED_LEGS]),
    ...inked("shade", [[12.5, 2, 1.5, 7]]),
    ...inked("hole", [[2.5, 4, 1, 2], [9, 4, 1, 2]]),
  ];
}

// Turned to its laptop as it types, the shapes `behind` it drawn first.
function turned({ nearArm, farArm, laptop = [], behind = [] }) {
  const farArms = farArm ? [farArm] : [];
  return [
    ...inked("laptop", behind),
    ...inked("body", [TURNED_BODY, ...TURNED_LEGS]),
    ...inked("shade", TURNED_SHADES),
    ...inked("hole", TURNED_EYES),
    ...inked("body", farArms),
    ...inked("shade", farArms),
    ...inked("body", [nearArm]),
    ...inked("laptop", laptop),
  ];
}

// Its side to you in the air, happy, one arm up.
function sideways(rows) {
  const body = [[2, 1, 12, 8], [0, 2, 2, 2], ...LEGS];
  const eyes = [
    [3, 3, 1, 1], [2, 4, 1, 1], [4, 4, 1, 1],
    [8, 3, 1, 1], [7, 4, 1, 1], [9, 4, 1, 1],
  ];
  return [
    ...inked("body", lifted(body, rows)),
    ...inked("shade", lifted([[11, 1, 3, 8]], rows)),
    ...inked("hole", lifted(eyes, rows)),
  ];
}
