// Working: laptops rain down into a wall around Bit. It peeks over the top, waves
// a white flag, and the whole wall comes down.
import { hold, inked, shifted } from "../../icons/pixel-art.js";
import { ARMS, STAGE_COLUMNS, atLaptop, bit, holdingLaptop } from "../body.js";
import { dust } from "../effects.js";
import { countUp, shaken } from "../motion.js";

// A closed laptop, and where each one lands by its top left corner: three rows,
// from the bottom up.
const LAPTOP_WIDTH = 11;
const LAPTOP_HEIGHT = 6;
const BOTTOM_ROW = [[10.5, 12], [-1, 12], [22, 12], [-12.5, 12], [33.5, 12]];
const MIDDLE_ROW = [[4.75, 6], [16.25, 6], [-6.75, 6], [27.75, 6]];
const TOP_ROW = [[10.5, 0], [-1, 0], [22, 0]];
const SPOTS = [...BOTTOM_ROW, ...MIDDLE_ROW, ...TOP_ROW];
const WALL = wall(SPOTS.length);

const FALL_ROWS = 12;
const COLLAPSE_FRAMES = 8;

export function buildFortress() {
  const peek = (rise, look) => [...peeking({ rise, look }), ...WALL];
  const waving = countUp(6).flatMap((index) => hold([...whiteFlag(index % 2 === 1), ...WALL], 2));

  return [
    ...hold(atLaptop({ eyes: "atYou", arms: ARMS.level }), 3),
    ...hold(holdingLaptop({ eyes: "wide" }), 3),
    ...SPOTS.flatMap(landing),
    ...hold(WALL, 8),
    peek(3, 0), ...hold(peek(5, -1), 6), ...hold(peek(5, 1), 6), peek(3, 0),
    ...hold(WALL, 5),
    ...waving,
    ...hold(WALL, 3),
    ...shaken(hold(WALL, 5), 0.5),
    ...countUp(COLLAPSE_FRAMES).map((index) => collapsing(index + 1)),
    ...hold(bit({ eyes: "wide" }), 5),
    bit({ eyes: "shut" }),
    ...hold(holdingLaptop({ eyes: "open" }), 3),
    ...hold(atLaptop({ eyes: "focused", arms: ARMS.level }), 3),
  ];
}

function closedLaptop([x, y]) {
  return [
    ...inked("laptop", [[x, y, LAPTOP_WIDTH, LAPTOP_HEIGHT - 0.5]]),
    ...inked("shade", [[x, y + 4.5, LAPTOP_WIDTH, 1]]),
    ...inked("hole", [[x + 4.75, y + 1.75, 1.5, 1.5]]),
  ];
}

function wall(laptopCount) {
  return SPOTS.slice(0, laptopCount).flatMap(closedLaptop);
}

// The laptop of a spot on its way down, then in place, the wall jolted by it.
// The bottom row hides Bit.
function landing([x, y], index) {
  const isBottom = index < BOTTOM_ROW.length;
  const inside = isBottom ? bit({ eyes: "wide" }) : [];
  const impact = isBottom ? dust({ x: x + 5, age: 1 }) : [];
  const jolt = index % 2 ? 0.75 : -0.75;
  return [
    [...inside, ...wall(index), ...closedLaptop([x, y - FALL_ROWS])],
    shifted([...inside, ...wall(index + 1), ...impact], jolt),
  ];
}

// Bit's head `rise` rows over the wall, its eyes `look` columns to a side.
function peeking({ rise, look }) {
  return [
    ...inked("body", [[11, -rise, 10, rise + 1]]),
    ...inked("hole", [[13 + look, 2 - rise, 2, 3], [17 + look, 2 - rise, 2, 3]]),
  ];
}

function whiteFlag(isSwungDown) {
  const tipY = isSwungDown ? -13 : -15;
  return [
    ...inked("faint", [[21, -14, 1, 15]]),
    ...inked("body", [[22, -14, 4, 5], [26, tipY, 4, 5]]),
  ];
}

// The laptops tumbling off to both sides, `age` frames after the wall gave way.
function collapsing(age) {
  const tumbling = SPOTS.flatMap(([x, y], index) => {
    const offMiddle = x + LAPTOP_WIDTH / 2 - STAGE_COLUMNS / 2;
    const side = Math.sign(offMiddle) || (y ? -1 : 1);
    const drift = side * age * (4 + (index % 3));
    const topple = (12 - y) * 0.1 * age;
    const fall = age * age * 0.9 - age * 2;
    return closedLaptop([x + drift, y - topple + fall]);
  });
  return [
    ...bit({ eyes: age > 2 ? "wide" : "shut" }),
    ...tumbling,
    ...dust({ x: STAGE_COLUMNS / 2, age: Math.min(age, 5) }),
  ];
}
