// Idle: Bit gets up fast asleep, walks into one wall and then the other, and
// settles down where it was.
import { hold, inked, mirrored } from "../../icons/pixel-art.js";
import { BODY_WIDTH, BODY_X, STAGE_COLUMNS, bit, facing } from "../body.js";
import { bigZ, ring, smallZ } from "../effects.js";
import { shaken, steps } from "../motion.js";

const STEP_COLUMNS = 5;

export function sleepwalk({ left, right }) {
  const rightmostX = right - BODY_WIDTH;
  const standing = bit({ eyes: "shut" });
  const sleeping = [...bit({ feet: 0, eyes: "shut" }), ...smallZ(22, 8)];

  return [
    ...hold(standing, 3),
    ...walk({ from: BODY_X, to: left + 4 }),
    ...bump({ isRightward: false, wallX: left }),
    ...walk({ from: left + 6, to: rightmostX - 3 }),
    ...bump({ isRightward: true, wallX: rightmostX }),
    ...walk({ from: rightmostX - 6, to: BODY_X + 1 }),
    ...hold(standing, 2),
    bit({ height: 7, eyes: "shut" }),
    ...hold(sleeping, 6),
  ];
}

// Slow steps with its eyes shut, a "z" trailing behind its head.
function walk({ from, to }) {
  const isRightward = to > from;
  const by = isRightward ? STEP_COLUMNS : -STEP_COLUMNS;

  return steps({ from, to, by }).flatMap((x, index) => {
    const isLifted = index % 2 === 1;
    const isSmall = index % 4 < 2;
    const sway = isLifted ? 1 : 0;
    const trailing = isSmall
      ? smallZ(isRightward ? x - 3 : x + 9, 3 - sway)
      : bigZ(isRightward ? x - 7 : x + 12, -1 - sway);
    const walking = facing({ isRightward, x, lift: sway, eyes: "shut" });
    return hold([...walking, ...trailing], 2);
  });
}

// Flat against the wall among stars, then it turns round; `wallX` is where Bit
// stands when it touches the wall.
function bump({ isRightward, wallX }) {
  const away = isRightward ? -1 : 1;
  const leftEdge = isRightward ? STAGE_COLUMNS - BODY_WIDTH - wallX : wallX;
  const flatOnLeft = [
    ...ring({ x: leftEdge + 3, y: 3, radius: 4, ink: "faint", dots: 8 }),
    ...inked("body", [[leftEdge, 6, 6, 11], [leftEdge + 0.5, 17, 2, 1], [leftEdge + 3.5, 17, 2, 1]]),
    ...inked("hole", [[leftEdge + 0.5, 10, 2, 1], [leftEdge + 3.5, 10, 2, 1]]),
  ];
  const flat = isRightward ? mirrored(flatOnLeft, STAGE_COLUMNS) : flatOnLeft;

  return [
    ...shaken(hold(flat, 3), 0.75),
    ...hold(flat, 3),
    ...hold(facing({ isRightward, x: wallX + away * 3, dip: 1, eyes: "shut" }), 2),
    ...hold(facing({ isRightward: !isRightward, x: wallX + away * 4, eyes: "shut" }), 2),
  ];
}
