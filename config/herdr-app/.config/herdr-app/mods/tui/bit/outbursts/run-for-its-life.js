// Working hard: Bit grabs its laptop and tears back and forth across the room,
// papers flying, crashes out of sight, and tiptoes back when it looks safe.
import { hold, inked, mirrored } from "../../icons/pixel-art.js";
import { ARMS, BODY_WIDTH, BODY_X, STAGE_COLUMNS, TURNED_X, atLaptop, holdingLaptop, turned } from "../body.js";
import { dust, ring } from "../effects.js";
import { countUp, shaken, steps } from "../motion.js";

// Bit, its laptop and most of its trail are out of sight this far past a wall.
const OUT_OF_SIGHT_COLUMNS = 26;
const PAPER_FRAMES = 7;

export function runForItsLife({ left, right }) {
  const nowhere = [];
  const across = { from: right, to: left - OUT_OF_SIGHT_COLUMNS };
  const acrossBack = { from: left - 8, to: right + OUT_OF_SIGHT_COLUMNS - 4 };
  const start = sprint({ from: 12, to: left - OUT_OF_SIGHT_COLUMNS, by: -7 });
  const startWithPapers = start.map((frame, index) => (
    index < PAPER_FRAMES ? [...frame, ...papers(index)] : frame
  ));

  return [
    ...hold(atLaptop({ eyes: "atYou", arms: ARMS.level }), 3),
    ...hold(startled(), 3),
    running({ x: TURNED_X }),
    ...countUp(8).map(spinningItsFeet),
    ...startWithPapers, ...hold(nowhere, 4),
    ...sprint({ ...acrossBack, by: 12 }), ...hold(nowhere, 3),
    ...sprint({ ...across, by: -14 }), ...hold(nowhere, 3),
    ...sprint({ ...acrossBack, by: 16 }),
    ...shaken(countUp(6).map((age) => crash({ x: right - 1, age })), 1.5), ...hold(nowhere, 10),
    ...tiptoeBack(left),
    ...hold(holdingLaptop({ eyes: "open" }), 2),
    ...hold(atLaptop({ eyes: "focused", arms: ARMS.level }), 3),
  ];
}

function startled() {
  return [
    ...holdingLaptop({ lift: 5, feet: 2, eyes: "wide" }),
    ...inked("sweat", [[8, 2, 1, 2], [23, 2, 1, 2], [6, 6, 1, 2], [25, 6, 1, 2]]),
  ];
}

// Bit at column `x` with its laptop under its arm.
function running({ x, isRightward = false, lift = 0, eyes = "wide" }) {
  const leftward = (leftX) => [
    ...turned({ x: leftX, lift, eyes }),
    ...inked("laptop", [[leftX - 5, 13 - lift, 6, 1]]),
  ];
  if (!isRightward) return leftward(x);
  return mirrored(leftward(STAGE_COLUMNS - BODY_WIDTH - x), STAGE_COLUMNS);
}

// Its feet a blur, going nowhere yet.
function spinningItsFeet(_, index) {
  const isOdd = index % 2 === 1;
  const blur = isOdd ? inked("body", [[14, 17.5, 3, 0.5], [20, 17, 3, 0.5]]) : [];
  return [
    ...running({ x: TURNED_X + (isOdd ? 1 : 0) }),
    ...dust({ x: 22, age: index % 3 }),
    ...blur,
  ];
}

// From one column to the other, dust and lines of speed behind it.
function sprint({ from, to, by }) {
  const isRightward = by > 0;
  return steps({ from, to, by }).map((x, index) => {
    const behind = (columns) => x + 3 + (isRightward ? -columns : columns);
    const trail = [
      [behind(11), 15, 4, 3], [behind(17), 16, 3, 2], [behind(22), 14, 2, 2], [behind(27), 17, 2, 1],
      [behind(12), 10, 7, 0.5], [behind(14), 13, 9, 0.5],
    ];
    return [
      ...inked("faint", trail),
      ...running({ x, isRightward, lift: index % 2 ? 1.5 : 0 }),
    ];
  });
}

// The papers it leaves in the air, `age` frames after it took off.
function papers(age) {
  const fall = (speed, pull) => age * age * pull - age * speed;
  return inked("body", [
    [20 + age, 6 + fall(2, 0.4), 2, 2.5],
    [13 - age * 0.5, 9 + fall(3, 0.5), 2.5, 2],
    [27, 3 + fall(1.5, 0.45), 2, 2],
  ]);
}

function crash({ x, age }) {
  return ring({ x, y: 10, radius: 3 + age * 2.5, ink: age % 2 ? "faint" : "body", dotSize: 2 });
}

// Peeks round the wall it didn't crash into, then sneaks in step by step.
function tiptoeBack(left) {
  const peek = (x, eyes) => running({ x, isRightward: true, eyes });
  const sneaking = steps({ from: left - 1, to: BODY_X + 1, by: 3 }).map((x, index) => (
    running({ x, isRightward: true, lift: index % 2, eyes: "atYou" })
  ));
  return [
    peek(left - 7, "atYou"),
    ...hold(peek(left - 5, "atYou"), 8),
    peek(left - 5, "shut"),
    ...hold(peek(left - 5, "atYou"), 4),
    ...sneaking,
  ];
}
