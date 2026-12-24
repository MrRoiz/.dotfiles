// How Bit gets around: its positions and leaps, the dash back to the middle, and
// the jolts of a blow.
import { shifted } from "../icons/pixel-art.js";
import { BODY_X, facing } from "./body.js";

const DASH_COLUMNS = 10;
// So near the middle, Bit needs no dash to get there.
const NEAR_COLUMNS = 4;

// The numbers from 0 up to `count`, itself left out.
export function countUp(count) {
  return Array.from({ length: count }, (_, index) => index);
}

// The positions from `from` until `to`, `by` columns apart; none when `to` lies
// the other way.
export function steps({ from, to, by }) {
  const count = Math.floor((to - from) / by) + 1;
  return countUp(Math.max(0, count)).map((index) => from + index * by);
}

// One leap from column `from` to column `to`, as high as `height` halfway: the
// moments in the air, as { x, lift, frame }.
export function leap({ from, to, height, frameCount }) {
  return countUp(frameCount).map((index) => {
    const progress = (index + 1) / (frameCount + 1);
    const x = Math.round(from + (to - from) * progress);
    const lift = Math.round(4 * height * progress * (1 - progress));
    const frame = facing({ isRightward: to > from, x, lift, feet: 2, eyes: "wide" });
    return { x, lift, frame };
  });
}

// Back to the middle from wherever Bit is in `frame`, so that a click never makes
// it jump from one place to another.
export function dashToMiddle(frame) {
  const [x] = frame.find(({ ink }) => ink === "body").shape;
  if (Math.abs(BODY_X - x) <= NEAR_COLUMNS) return [];

  const isRightward = x < BODY_X;
  const by = isRightward ? DASH_COLUMNS : -DASH_COLUMNS;
  return steps({ from: x + by, to: BODY_X, by }).map((dashX, index) => (
    facing({ isRightward, x: dashX, lift: index % 2, eyes: "wide" })
  ));
}

// The frames jolted from side to side by up to `reach` columns.
export function shaken(frames, reach) {
  const jolts = [reach, -reach, reach / 2, -reach / 2];
  return frames.map((frame, index) => shifted(
    frame,
    jolts[index % jolts.length],
    index % 2 ? 0 : reach / 2,
  ));
}
