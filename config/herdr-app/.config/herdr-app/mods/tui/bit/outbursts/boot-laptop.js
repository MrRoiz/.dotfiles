// Overloaded: Bit backs up, charges and kicks its laptop out of the room. It
// enjoys the peace until the laptop comes back and lands on its head.
import { hold, inked, shifted } from "../../icons/pixel-art.js";
import { ARMS, BODY_WIDTH, LAPTOP, TURNED_X, atLaptop, bit, turned } from "../body.js";
import { ring } from "../effects.js";
import { countUp, shaken, steps } from "../motion.js";

// As far as Bit backs up, in a room with space for it.
const RUN_UP_X = 36;
const KICK_X = 9;
const LAPTOP_ON_FLOOR = inked("laptop", LAPTOP);

export function bootLaptop({ right }) {
  const runUpX = Math.min(RUN_UP_X, right - BODY_WIDTH - 2);
  return [
    ...hold(atLaptop({ eyes: "wide", arms: ARMS.level }), 4),
    ...hold(atLaptop({ eyes: "shut", arms: ARMS.level }), 3),
    ...runUp(runUpX),
    ...kick(),
    ...hold(turned({ x: KICK_X + 1, eyes: "wide" }), 5),
    ...enjoyThePeace(),
    ...laptopComesBack(),
    ...backToWork(),
  ];
}

// Backs up to `farX`, scrapes the floor with its feet and charges.
function runUp(farX) {
  const backing = steps({ from: TURNED_X + 2, to: farX - 1, by: 4 }).map((x, index) => (
    turned({ x, lift: index % 2, eyes: "focused" })
  ));
  const scraping = countUp(8).map((index) => {
    const kickedUp = farX + BODY_WIDTH + 1 + (index % 3);
    return [
      ...turned({ x: farX + (index % 2) * 0.75, dip: 2.5, eyes: "straining" }),
      ...inked("faint", [[kickedUp, 15.5, 3, 2], [kickedUp + 4, 16.5, 2, 1.5]]),
    ];
  });
  const charging = steps({ from: farX - 6, to: TURNED_X, by: -7 }).map((x) => [
    ...turned({ x, lift: 1, eyes: "straining" }),
    ...inked("faint", [[x + 12, 9, 7, 0.5], [x + 13, 12, 10, 0.5], [x + 12, 15, 8, 0.5]]),
  ]);
  return [...backing, ...scraping, ...charging].map((frame) => [...LAPTOP_ON_FLOOR, ...frame]);
}

function kick() {
  const kicking = turned({ x: KICK_X, dip: 1, eyes: "shut" });
  const watching = turned({ x: KICK_X + 1, eyes: "wide" });
  const impact = ring({ x: 5, y: 12, radius: 4, ink: "body", dotSize: 2 });
  const fadingImpact = ring({ x: 5, y: 12, radius: 7, ink: "faint", dotSize: 1.5 });
  return shaken([
    [...kicking, ...impact, ...spinningLaptop({ x: 1, y: 8, turn: 1 })],
    [...kicking, ...fadingImpact, ...spinningLaptop({ x: -8, y: 1, turn: 2 })],
    [...watching, ...spinningLaptop({ x: -17, y: -6, turn: 3 })],
    [...watching, ...spinningLaptop({ x: -26, y: -13, turn: 0 })],
  ], 1);
}

function enjoyThePeace() {
  const dancing = [0, 1, 2, 2, 1, 0].map((lift) => bit({ lift, eyes: "happy" }));
  return [
    ...hold(bit({ eyes: "shut" }), 4),
    ...hold(bit({ height: 9, eyes: "shut" }), 5),
    ...hold(bit({ width: 11, height: 7, eyes: "happy" }), 5),
    ...dancing, ...dancing,
  ];
}

// Flies in from behind Bit, bounces off its head and lands where it was.
function laptopComesBack() {
  const incoming = [[54, -4], [46, -1], [38, 2], [30, 5]].map(([x, y], turn) => {
    const isNoticed = turn === 3;
    return [...bit({ eyes: isNoticed ? "open" : "happy" }), ...spinningLaptop({ x, y, turn })];
  });
  const flattened = bit({ width: 13, height: 5, eyes: "shut" });
  const impact = ring({ x: 20, y: 9, radius: 5, ink: "body", dotSize: 1.5, dots: 8 });
  const fadingImpact = ring({ x: 20, y: 9, radius: 8, ink: "faint", dots: 8 });
  const bonk = shaken([
    [...flattened, ...spinningLaptop({ x: 20, y: 6, turn: 0 }), ...impact],
    [...flattened, ...spinningLaptop({ x: 17, y: 0, turn: 1 }), ...fadingImpact],
    [...flattened, ...spinningLaptop({ x: 13, y: -5, turn: 2 })],
    [...bit({ width: 12, height: 6, eyes: "shut" }), ...spinningLaptop({ x: 10, y: -4, turn: 3 })],
  ], 1);
  const landed = [
    ...turned({ eyes: "wide", dip: 0.5 }),
    ...LAPTOP_ON_FLOOR,
    ...inked("faint", [[4, 16, 2, 1.5], [16, 16.5, 2, 1]]),
  ];

  return [
    ...incoming,
    ...bonk,
    [...bit({ height: 7, eyes: "wide" }), ...spinningLaptop({ x: 8, y: 3, turn: 0 })],
    [...turned({ x: TURNED_X - 1, eyes: "wide" }), ...shifted(LAPTOP_ON_FLOOR, 0, -4)],
    ...shaken(hold(landed, 3), 0.5),
  ];
}

function backToWork() {
  return [
    ...hold(atLaptop({ eyes: "atYou", arms: ARMS.level }), 7),
    ...hold(atLaptop({ eyes: "shut", arms: ARMS.level }), 4),
    ...hold(atLaptop({ eyes: "straining", arms: ARMS.level }), 2),
  ];
}

// The closed laptop around its middle, at one of four quarters of half a turn.
function spinningLaptop({ x, y, turn }) {
  const alongDiagonal = countUp(7);
  const quarters = [
    [[x - 5, y - 0.75, 10, 1.5]],
    alongDiagonal.map((index) => [x - 3.5 + index, y - 3.5 + index, 1.5, 1.5]),
    [[x - 0.75, y - 5, 1.5, 10]],
    alongDiagonal.map((index) => [x + 2.5 - index, y - 3.5 + index, 1.5, 1.5]),
  ];
  return inked("laptop", quarters[turn]);
}
