// Needs you: Bit takes a run-up and hurls its exclamation mark down at the name of
// who needs you, in the bar. It blows up, and an arrow points at the name.
import { hold, inked, shifted } from "../../icons/pixel-art.js";
import { BODY_X, EXCLAMATION, STAGE_ROWS, bit, crouched, turned } from "../body.js";
import { BESIDE_ARROW_COLUMNS, downArrow, exclamation, ring } from "../effects.js";
import { countUp, leap, shaken, steps } from "../motion.js";

const BLAST_FRAMES = 12;
const POINTING_FRAMES = 20;

export function throwExclamation({ left, right, nameX }) {
  const runUpX = right - 16;
  const besideX = nameX + BESIDE_ARROW_COLUMNS;
  const wholeRoom = [left, -STAGE_ROWS * 2, right - left, STAGE_ROWS * 3];
  const flash = (ink) => inked(ink, [wholeRoom]);

  return [
    ...hold([...crouched("open"), ...EXCLAMATION], 2),
    ...hold([...bit({ lift: 4, feet: 2, eyes: "wide" }), ...EXCLAMATION], 2),
    ...hold(carrying({ x: BODY_X - 2 }), 3),
    ...runUp(runUpX),
    ...hurl(nameX),
    flash("alert"), flash("body"),
    ...shaken(countUp(BLAST_FRAMES).map((age) => blast({ nameX, age })), 2.5),
    turned({ x: nameX + 15, lift: 1, eyes: "wide" }),
    ...countUp(POINTING_FRAMES).map((index) => pointing({ nameX, besideX, index })),
    ...leap({ from: besideX, to: BODY_X, height: 2, frameCount: 2 }).map(({ frame }) => frame),
    ...getANewOne(),
  ];
}

// Bit with its exclamation mark lying over its head like a spear.
function carrying({ x, lift = 0, eyes = "wide" }) {
  const spearX = x + 2;
  const spearY = 5 - lift;
  return [
    ...turned({ x, lift, eyes }),
    ...inked("alert", [[spearX - 5, spearY, 10, 2.5], [spearX + 7.5, spearY, 2.5, 2.5]]),
    ...inked("body", [[x + 5, 7 - lift, 2, 3]]),
  ];
}

// Backs up to `farX`, takes aim and charges.
function runUp(farX) {
  const backing = steps({ from: BODY_X, to: farX - 1, by: 5 }).map((x, index) => (
    carrying({ x, lift: index % 2, eyes: "atYou" })
  ));
  const aiming = countUp(8).map((index) => (
    carrying({ x: farX + (index % 2) * 0.75, eyes: index < 4 ? "shut" : "focused" })
  ));
  const charging = steps({ from: farX - 4, to: BODY_X + 5, by: -7 }).map((x, index) => [
    ...carrying({ x, lift: index % 2 ? 2 : 0 }),
    ...inked("faint", [[x + 12, 16, 4, 2], [x + 18, 17, 3, 1], [x + 13, 11, 6, 0.5]]),
  ]);
  return [...backing, ...aiming, ...charging];
}

// Leaps up beside the name and throws the mark down at it.
function hurl(nameX) {
  const topX = Math.min(nameX + 16, BODY_X);
  const leaping = [[9, 6], [4, 11], [0, 14]].map(([columnsOff, lift]) => (
    carrying({ x: topX + columnsOff, lift })
  ));
  const falling = [[2, 14, -6], [3, 13, 2], [3, 10, 10]].map(([columnsOn, lift, bottom]) => [
    ...turned({ x: topX - columnsOn, lift, eyes: "wide" }),
    ...exclamation({ x: nameX, bottom, size: 1.25 }),
    ...inked("faint", [
      [nameX - 3, bottom - 17, 0.5, 7],
      [nameX, bottom - 20, 0.5, 8],
      [nameX + 3, bottom - 17, 0.5, 7],
    ]),
  ]);
  return [...leaping, ...falling];
}

// Two rings and rubble flying out of the name, and Bit knocked back by it.
function blast({ nameX, age }) {
  const rubble = countUp(6).map((index) => {
    const drift = (index - 2.5) * (1.5 + age * 1.1);
    const rise = age * (3 + (index % 3)) * 0.8 - age * age * 0.28;
    return [nameX + drift, 14 - rise, 2, 2];
  });
  return [
    ...ring({ x: nameX, y: 17, radius: 3 + age * 4, ink: age % 2 ? "body" : "alert", dotSize: 2.5 }),
    ...ring({ x: nameX, y: 17, radius: age * 2.5, ink: "alert", dotSize: 2 }),
    ...inked("faint", rubble),
    ...knockedBack({ nameX, age }),
  ];
}

function knockedBack({ nameX, age }) {
  const isInTheAir = age < 3;
  const isDown = age < 6;
  if (isInTheAir) return turned({ x: nameX + 15 + age * 2, lift: 5 - age * 2, eyes: "shut" });
  if (isDown) return turned({ x: nameX + 19, dip: 2, eyes: "shut" });
  return turned({ x: nameX + 19, eyes: "wide" });
}

// Bit and the arrow jump by turns, as it looks from the name to you.
function pointing({ nameX, besideX, index }) {
  const isArrowDown = index % 4 < 2;
  const isLookingAtName = index % 8 < 4;
  return [
    ...turned({ x: besideX, lift: isArrowDown ? 0 : 2, eyes: isLookingAtName ? "wide" : "atYou" }),
    ...downArrow({ x: nameX, top: isArrowDown ? 7 : 4 }),
  ];
}

// Another exclamation mark drops in beside it.
function getANewOne() {
  const staring = bit({ eyes: "wide" });
  return [
    ...hold(staring, 2),
    [...staring, ...shifted(EXCLAMATION, 0, -9)],
    ...hold([...bit({ eyes: "shut" }), ...EXCLAMATION], 2),
    ...hold([...staring, ...EXCLAMATION], 4),
  ];
}
