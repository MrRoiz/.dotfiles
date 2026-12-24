// What Bit does while a mood lasts: each pose is a loop of frames (body.js). A
// frame held for a while is one object, so the clock sees nothing change.
// Extend: add a pose to POSES, how it starts and ends to TRANSITIONS
// (transitions.js), what a click does to REACTIONS (reactions.js) and the mood
// that picks it to mood.js.
import { QUICK_FRAME_MS, SPRITE_FRAME_MS, hold, inked } from "../icons/pixel-art.js";
import {
  ARMS,
  EXCLAMATION,
  NEAR_GLASS,
  atLaptop,
  bit,
  crouched,
} from "./body.js";

// As fast as Clawd types, so while it does, Bit adds no redraws.
const TYPING_FRAME_MS = SPRITE_FRAME_MS * 3;
const CALM_FRAME_MS = SPRITE_FRAME_MS * 6;

// A "z" by its top left corner, as it leaves the head and once it has grown.
const smallZ = (x, y) => (
  inked("faint", [[x, y, 3, 0.5], [x + 1.5, y + 0.5, 1, 1], [x + 0.5, y + 1.5, 1, 1], [x, y + 2.5, 3, 0.5]])
);
const bigZ = (x, y) => (
  inked("faint", [[x, y, 4, 1], [x + 2, y + 1, 1, 1], [x + 1, y + 2, 1, 1], [x, y + 3, 4, 1]])
);

// A pose that leaves the floor sets `endsAtRest`: it is left only on its last
// frame, back on its feet.
export const POSES = {
  jumping: { frames: jumpFrames(), frameMs: QUICK_FRAME_MS, endsAtRest: true },
  pressing: { frames: pressFrames(), frameMs: QUICK_FRAME_MS },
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

// Its face against the glass, staring at you; twice it leans in and its eyes
// turn into exclamation marks, so it reads as asking and not just as close.
function pressFrames() {
  const [nearBody] = NEAR_GLASS;
  const pleading = [
    ...inked("body", [[2, 0, 28, 18]]),
    ...inked("alert", [[8, 2, 4, 9], [8, 13, 4, 3], [20, 2, 4, 9], [20, 13, 4, 3]]),
  ];
  const blink = [nearBody, ...inked("hole", [[9, 10, 4, 2], [19, 10, 4, 2]])];

  return [
    ...hold(NEAR_GLASS, 8),
    ...hold(pleading, 6), ...hold(NEAR_GLASS, 3), ...hold(pleading, 6),
    ...hold(NEAR_GLASS, 6), ...hold(blink, 2), ...hold(NEAR_GLASS, 3),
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
