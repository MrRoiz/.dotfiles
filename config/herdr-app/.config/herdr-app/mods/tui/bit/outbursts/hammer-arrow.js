// Ignored: Bit storms off, comes back pushing an arrow bigger than itself, climbs
// on it and hammers it down into the name of who needs you, in the bar.
import { hold, inked, shifted } from "../../icons/pixel-art.js";
import { BODY_X, STAGE_COLUMNS, STAGE_ROWS, bit, facing, turned } from "../body.js";
import { BESIDE_ARROW_COLUMNS, dust, exclamation, pleading, ring } from "../effects.js";
import { countUp, leap, shaken, steps } from "../motion.js";

const PUSH_COLUMNS = 5;
// How deep the arrow is after each blow; the last one buries it.
const DEPTHS = [0, 4, 8, 13, STAGE_ROWS];
const SQUASHED = { width: 12, height: 6 };

export function hammerArrow({ right, nameX }) {
  const nowhere = [];
  const home = leap({ from: nameX - 5, to: BODY_X, height: 5, frameCount: 4 });

  return [
    ...hold(bit({ eyes: "furious" }), 5),
    ...stormOff(right), ...hold(nowhere, 3),
    ...shaken(countUp(12).map((index) => rummaging({ right, index })), 1), ...hold(nowhere, 3),
    ...pushIn({ from: right + 8, nameX }),
    ...climb(nameX),
    ...hold(onArrow({ nameX, depth: 0 }), 4),
    ...countUp(DEPTHS.length - 1).flatMap((index) => (
      blow({ nameX, from: DEPTHS[index], to: DEPTHS[index + 1] })
    )),
    ...hold(onArrow({ nameX, depth: STAGE_ROWS }), 7),
    ...home.map(({ frame }) => frame),
    ...hold(pleading(0), 3),
  ];
}

// The arrow over column `x`, its point on the floor or `depth` rows below it.
function giantArrow({ x, depth = 0 }) {
  return shifted([
    ...inked("alert", [
      [-4, 0, 8, 9],
      [-10, 9, 20, 2], [-8, 11, 16, 2], [-6, 13, 12, 2], [-4, 15, 8, 1.5], [-2, 16.5, 4, 1.5],
    ]),
    ...inked("hole", [[-1, 1.5, 2, 5], [-1, 7.5, 2, 2]]),
  ], x, depth);
}

function stormOff(right) {
  return steps({ from: BODY_X + 3, to: right, by: 6 }).map((x, index) => {
    const isStamping = index % 2 === 0;
    return [
      ...facing({ isRightward: true, x, lift: isStamping ? 0 : 2, eyes: "focused" }),
      ...(isStamping ? inked("faint", [[x - 3, 16, 3, 2]]) : []),
    ];
  });
}

// What flies out from behind the wall while it looks for the arrow: a mark
// every few frames, and dust.
function rummaging({ right, index }) {
  const marks = [0, 4, 8].flatMap((startsAt) => {
    const age = index - startsAt;
    if (age < 0 || age > 5) return [];
    const bottom = 8 - age * 6 + age * age * 1.2 + startsAt * 0.5;
    return exclamation({ x: right - 4 - age * 5, bottom, size: 0.75 });
  });
  const puff = index % 4 < 2 ? [right - 3, 12, 3, 5] : [right - 5, 10, 5, 4];
  return [...marks, ...inked("faint", [puff])];
}

function pushIn({ from, nameX }) {
  const pushing = steps({ from, to: nameX, by: -PUSH_COLUMNS }).map((x, index) => {
    const isStraining = index % 2 === 1;
    return [
      ...giantArrow({ x }),
      ...turned({ x: x + 8, dip: isStraining ? 1.5 : 0, eyes: "straining" }),
      ...inked("faint", [[x + 19 + (index % 2), 16, 3, 2]]),
    ];
  });
  const inPlace = [...giantArrow({ x: nameX }), ...turned({ x: nameX + BESIDE_ARROW_COLUMNS, eyes: "atYou" })];
  return [...pushing, ...hold(inPlace, 5)];
}

function climb(nameX) {
  return [[15, 9], [12, 17], [5, 23], [-3, 22]].map(([columnsOff, lift]) => [
    ...giantArrow({ x: nameX }),
    ...turned({ x: nameX + columnsOff, lift, feet: 2, eyes: "wide" }),
  ]);
}

// Bit glaring on top of the arrow, or `lift` rows over it.
function onArrow({ nameX, depth, lift = 0, pose = {} }) {
  const top = STAGE_ROWS - depth;
  return [
    ...giantArrow({ x: nameX, depth }),
    ...shifted(bit({ eyes: "furious", ...pose }), nameX - STAGE_COLUMNS / 2, -top - lift),
  ];
}

// Jumps and comes down on the arrow, which sinks from one depth to the next.
function blow({ nameX, from, to }) {
  const over = (lift) => onArrow({ nameX, depth: from, lift });
  const hit = countUp(3).map((age) => [
    ...onArrow({ nameX, depth: to, pose: age < 2 ? SQUASHED : {} }),
    ...dust({ x: nameX, age: age * 1.5 }),
    ...ring({ x: nameX, y: 17, radius: 7 + age * 5, ink: age % 2 ? "faint" : "alert", dotSize: 1.5 }),
  ]);
  return [
    onArrow({ nameX, depth: from, pose: SQUASHED }),
    over(3), ...hold(over(5), 2), over(2),
    ...shaken(hit, 1.5),
  ];
}
