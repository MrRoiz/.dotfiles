// What Bit does while a mood lasts: each pose is a loop of frames (body.js). A
// frame held for a while is one object, so the clock sees nothing change.
// Extend: add a pose to POSES, how it starts and ends to TRANSITIONS
// (transitions.js), what a click does to REACTIONS (reactions.js), what many do
// to OUTBURSTS (outbursts/outbursts.js) and the mood that picks it to mood.js.
import { QUICK_FRAME_MS, SPRITE_FRAME_MS, hold, inked } from "../icons/pixel-art.js";
import {
  ARMS,
  BODY_WIDTH,
  BODY_X,
  EXCLAMATION,
  atLaptop,
  bit,
  crouched,
  facing,
} from "./body.js";
import { bigZ, exclamation, pleading, smallZ } from "./effects.js";
import { steps } from "./motion.js";

// As fast as Clawd types, so while it does, Bit adds no redraws.
const TYPING_FRAME_MS = SPRITE_FRAME_MS * 3;
const CALM_FRAME_MS = SPRITE_FRAME_MS * 6;

// A pose that leaves the floor sets `endsAtRest`: it is left only on its last
// frame, back on its feet. The panic depends on the room, so Bit adds it itself
// (bit.js).
export const POSES = {
  jumping: { frames: jumpFrames(), frameMs: QUICK_FRAME_MS, endsAtRest: true },
  hopping: { frames: hopFrames(), frameMs: QUICK_FRAME_MS, endsAtRest: true },
  typing: { frames: typeFrames(), frameMs: TYPING_FRAME_MS },
  hurrying: { frames: hurryFrames(), frameMs: TYPING_FRAME_MS },
  scrambling: { frames: scrambleFrames(), frameMs: QUICK_FRAME_MS },
  dozing: { frames: dozeFrames(), frameMs: CALM_FRAME_MS },
};

// Crouches and leaps with huge eyes, then stands staring at you a moment.
function jumpFrames() {
  const leap = (rows) => [...bit({ lift: rows, feet: 2, eyes: "wide" }), ...EXCLAMATION];
  const crouch = [...crouched("open"), ...EXCLAMATION];
  const stare = [...bit({ eyes: "wide" }), ...EXCLAMATION];
  const top = leap(7);

  return [
    crouch, crouch,
    leap(3), leap(5), leap(6), top, top, top, leap(6), leap(5), leap(3),
    crouch,
    ...hold(stare, 10),
  ];
}

// Runs from wall to wall under its exclamation mark, sweat flying behind it, and
// stops in the middle to jump up and down at you.
export function panicking({ left, right }) {
  const leftmostX = left + 3;
  const rightmostX = right - BODY_WIDTH - 4;
  const toLeft = steps({ from: BODY_X - 5, to: leftmostX + 1, by: -5 }).map(runningLeft);
  const toRight = steps({ from: leftmostX + 5, to: rightmostX - 1, by: 5 }).map(runningRight);
  const toMiddle = steps({ from: rightmostX - 5, to: BODY_X + 2, by: -5 }).map(runningLeft);
  const frames = [
    ...toLeft, ...hold(skidding({ x: leftmostX, isRightward: false }), 2),
    ...toRight, ...hold(skidding({ x: rightmostX, isRightward: true }), 2),
    ...toMiddle,
    pleading(3), ...hold(pleading(5), 2), pleading(3), ...hold(pleading(0), 2),
  ];
  return { frames, frameMs: QUICK_FRAME_MS, endsAtRest: true };
}

const runningLeft = (x, index) => running({ x, index, isRightward: false });
const runningRight = (x, index) => running({ x, index, isRightward: true });

function running({ x, index, isRightward }) {
  const lift = index % 2 ? 2 : 0;
  const middle = x + BODY_WIDTH / 2;
  const behind = (columns) => middle + (isRightward ? -columns : columns);
  const wobble = index % 3;
  return [
    ...facing({ isRightward, x, lift, eyes: "wide" }),
    ...exclamation({ x: middle, bottom: 6 - lift }),
    ...inked("sweat", [[behind(8), 9 - wobble, 1, 1.5], [behind(11), 7 + wobble, 1, 1.5]]),
    ...(lift ? inked("faint", [[behind(7), 16.5, 2, 1.5]]) : []),
  ];
}

function skidding({ x, isRightward }) {
  const dust = isRightward
    ? [[x + 11, 15, 3, 3], [x + 15, 16.5, 2, 1.5]]
    : [[x - 4, 15, 3, 3], [x - 7, 16.5, 2, 1.5]];
  return [
    ...facing({ isRightward, x, dip: 1, eyes: "wide" }),
    ...exclamation({ x: x + BODY_WIDTH / 2, bottom: 6 }),
    ...inked("faint", dust),
  ];
}

// Happy little hops with a rest between them.
function hopFrames() {
  const hop = (rows) => bit({ lift: rows, eyes: "happy" });
  const crouch = crouched("happy");
  const top = hop(4);
  return [crouch, hop(2), hop(3), top, top, hop(3), hop(2), crouch, ...hold(hop(0), 14)];
}

// Types away, stops to stare at the screen, glances at you, then types all the
// faster and slams the last key so hard that the laptop jumps.
function typeFrames() {
  const typing = [
    atLaptop({ eyes: "focused", arms: ARMS.level }),
    atLaptop({ eyes: "focused", arms: ARMS.farTaps }),
    ...hold(atLaptop({ eyes: "focused", arms: ARMS.nearTaps }), 2),
  ];
  const rushing = [
    atLaptop({ eyes: "wide", arms: ARMS.farTaps }),
    atLaptop({ eyes: "wide", arms: ARMS.nearTaps, dip: 1 }),
  ];
  const stare = atLaptop({ eyes: "wide", arms: ARMS.level });
  const glance = atLaptop({ eyes: "atYou", arms: ARMS.level });
  const blink = atLaptop({ eyes: "shut", arms: ARMS.level });
  const windUp = atLaptop({ eyes: "wide", arms: ARMS.raised });
  const slam = atLaptop({ eyes: "shut", arms: ARMS.nearTaps, dip: 1.5, laptopLift: 1 });
  const proud = atLaptop({ eyes: "happy", arms: ARMS.level });

  return [
    ...repeat(typing, 6),
    ...hold(stare, 7),
    ...hold(glance, 5), blink, ...hold(glance, 5),
    ...repeat(rushing, 10),
    ...hold(windUp, 5), ...hold(slam, 2),
    ...hold(proud, 12),
  ];
}

// Types without a break, a drop of sweat flying off it, and only glances at
// you without stopping.
function hurryFrames() {
  const drops = [[22, 7, 1, 1.5], [24, 5.5, 1, 1.5], [26, 5.5, 1, 1.5], [27.5, 7, 1, 1.5]];
  const typing = (eyes) => drops.map((drop, index) => {
    const isNearTap = index % 2 === 1;
    const arms = isNearTap ? ARMS.nearTaps : ARMS.farTaps;
    return [...atLaptop({ eyes, arms, dip: isNearTap ? 0.5 : 0 }), ...inked("sweat", [drop])];
  });
  return [...repeat(typing("focused"), 6), ...typing("atYou"), ...repeat(typing("focused"), 2), ...typing("shut")];
}

// Hammers the keys with its eyes squeezed shut: the laptop hops, keys fly off
// it and sweat goes everywhere. Now and then it stares at the screen in shock.
function scrambleFrames() {
  const drops = [
    [[21, 7, 1, 1.5], [27, 6, 1, 1.5]],
    [[23, 5, 1, 1.5], [28.5, 8, 1, 1.5]],
    [[25, 4, 1, 1.5], [25, 9, 1, 1.5]],
    [[26.5, 4.5, 1, 1.5], [26, 7.5, 1, 1.5]],
  ];
  const keys = [
    [[9, 10, 1, 1], [5, 5, 1, 1]],
    [[8, 7, 1, 1], [11, 9, 1, 1]],
    [[6.5, 5, 1, 1], [12, 6, 1, 1]],
    [[4.5, 6, 1, 1], [11.5, 4, 1, 1]],
  ];
  const hammering = (eyes) => drops.map((sweat, index) => {
    const isNearTap = index % 2 === 1;
    return [
      ...atLaptop({
        eyes,
        arms: isNearTap ? ARMS.nearTaps : ARMS.farTaps,
        dip: isNearTap ? 1 : 0,
        laptopLift: isNearTap ? 0 : 0.5,
      }),
      ...inked("sweat", sweat),
      ...inked("laptop", keys[index]),
    ];
  });
  return [...repeat(hammering("straining"), 6), ...repeat(hammering("wide"), 3)];
}

// Sat down with its feet tucked in, a "z" floating up from its head, swaying
// and growing, the next one leaving as it goes. One eye opens now and then.
function dozeFrames() {
  const sleeping = bit({ feet: 0, eyes: "shut" });
  const leaving = smallZ(22, 8);
  const rising = [...sleeping, ...smallZ(24.5, 5.5)];
  const growing = [...sleeping, ...bigZ(23, 2.5)];
  const nextLeaving = [...sleeping, ...leaving, ...bigZ(26, 0)];
  const floating = [rising, growing, nextLeaving];
  const steps = [[...sleeping, ...leaving], ...repeat(floating, 4)];
  const peeking = bit({ feet: 0, eyes: "oneOpen" });

  return [...steps.flatMap((step) => hold(step, 3)), ...hold(peeking, 6)];
}

function repeat(frames, times) {
  return Array(times).fill(frames).flat();
}
