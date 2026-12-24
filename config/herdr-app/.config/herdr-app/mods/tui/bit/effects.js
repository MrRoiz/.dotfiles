// What shows around Bit: marks, arrows, dust and bursts, for its loops, moves,
// reactions and outbursts. All on the stage of body.js, whose floor is at row
// STAGE_ROWS.
import { inked } from "../icons/pixel-art.js";
import { bit } from "./body.js";
import { countUp } from "./motion.js";

const RING_DOTS = 16;
// From the column an arrow points down at to Bit beside it.
export const BESIDE_ARROW_COLUMNS = 11;

// A "z" by its top left corner, as it leaves the head and once it has grown.
export const smallZ = (x, y) => (
  inked("faint", [[x, y, 3, 0.5], [x + 1.5, y + 0.5, 1, 1], [x + 0.5, y + 1.5, 1, 1], [x, y + 2.5, 3, 0.5]])
);
export const bigZ = (x, y) => (
  inked("faint", [[x, y, 4, 1], [x + 2, y + 1, 1, 1], [x + 1, y + 2, 1, 1], [x, y + 3, 4, 1]])
);

// An exclamation mark by the middle of its foot, 2 columns wide and 8 rows high
// at `size` 1.
export function exclamation({ x, bottom, size = 1 }) {
  return inked("alert", [
    [x - size, bottom - 8 * size, 2 * size, 5 * size],
    [x - size, bottom - 2 * size, 2 * size, 2 * size],
  ]);
}

// The marks on both sides of Bit as it pleads.
export const PLEAS = [
  ...exclamation({ x: 4, bottom: 10 }),
  ...exclamation({ x: 28, bottom: 10 }),
];

// Bit `lift` rows up between two exclamation marks, staring at you.
export function pleading(lift) {
  return [...bit({ lift, feet: lift ? 2 : 1, eyes: "wide" }), ...PLEAS];
}

// An arrow 11 rows high that points down at column `x`.
export function downArrow({ x, top }) {
  return inked("alert", [
    [x - 1, top, 2, 6],
    [x - 4, top + 5, 8, 2],
    [x - 3, top + 7, 6, 1.5],
    [x - 2, top + 8.5, 4, 1.5],
    [x - 1, top + 10, 2, 1],
  ]);
}

// Dust kicked up on both sides of column `x`, flying apart as `age` grows from 0
// to 5.
export function dust({ x, age }) {
  const cloud = [3 - age * 0.4, 2 - age * 0.3];
  return inked("faint", [
    [x - 6 - age * 2.5, 16 - age * 0.8, ...cloud],
    [x - 9 - age * 3, 17 - age * 0.3, 2, 1],
    [x + 4 + age * 2.5, 16 - age * 0.8, ...cloud],
    [x + 8 + age * 3, 17 - age * 0.3, 2, 1],
  ]);
}

// Dots in a circle around a point.
export function ring({ x, y, radius, ink, dotSize = 1, dots = RING_DOTS }) {
  const shapes = countUp(dots).map((index) => {
    const angle = (index / dots) * 2 * Math.PI;
    const dotX = Math.round(x + Math.cos(angle) * radius);
    const dotY = Math.round(y + Math.sin(angle) * radius);
    return [dotX - dotSize / 2, dotY - dotSize / 2, dotSize, dotSize];
  });
  return inked(ink, shapes);
}
