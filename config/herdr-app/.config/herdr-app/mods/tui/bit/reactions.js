// What Bit does when you click it, once, by the pose it is in; then it goes back
// to that pose. Each starts and ends near the pose's own stance (body.js), so it
// fits into the loop.
// Extend: every pose in POSES (poses.js) needs its reaction here.
import { QUICK_FRAME_MS, hold, inked, mirrored } from "../icons/pixel-art.js";
import {
  ARMS,
  BODY_X,
  EXCLAMATION,
  NEAR_GLASS,
  SPARKS,
  STAGE_COLUMNS,
  atLaptop,
  bit,
  crouched,
  turned,
  yawning,
} from "./body.js";

export const REACTIONS = {
  jumping: { frames: leadTheWay(), frameMs: QUICK_FRAME_MS },
  pressing: { frames: getPoked(), frameMs: QUICK_FRAME_MS },
  hopping: { frames: takeABow(), frameMs: QUICK_FRAME_MS },
  typing: { frames: waveHello(), frameMs: QUICK_FRAME_MS },
  hurrying: { frames: shooAway(), frameMs: QUICK_FRAME_MS },
  scrambling: { frames: fumbleLaptop(), frameMs: QUICK_FRAME_MS },
  dozing: { frames: wakeWithAStart(), frameMs: QUICK_FRAME_MS },
};

// Turns to the terminals and hops their way, as the click takes you there.
function leadTheWay() {
  const toTerminals = ({ steps, lift = 0 }) => [
    ...mirrored(turned({ x: BODY_X - steps, lift, eyes: "wide" }), STAGE_COLUMNS),
    ...EXCLAMATION,
  ];
  const nudge = [
    toTerminals({ steps: 4, lift: 1 }),
    ...hold(toTerminals({ steps: 4, lift: 2 }), 2),
    toTerminals({ steps: 4, lift: 1 }),
    ...hold(toTerminals({ steps: 4 }), 2),
  ];

  return [
    [...crouched("open"), ...EXCLAMATION],
    ...hold(toTerminals({ steps: 0 }), 2),
    toTerminals({ steps: 1, lift: 1 }),
    toTerminals({ steps: 3, lift: 1 }),
    ...nudge, ...nudge,
    toTerminals({ steps: 2 }),
    ...hold([...bit({ eyes: "wide" }), ...EXCLAMATION], 3),
  ];
}

// Your finger lands in its eyes; then it beams, as you noticed it at last.
function getPoked() {
  const [nearBody] = NEAR_GLASS;
  const squeezed = inked("hole", [
    [9, 7, 2, 2], [11, 9, 2, 2], [9, 11, 2, 2],
    [21, 7, 2, 2], [19, 9, 2, 2], [21, 11, 2, 2],
  ]);
  const beaming = inked("hole", [
    [10, 7, 2, 2], [8, 9, 2, 2], [12, 9, 2, 2],
    [20, 7, 2, 2], [18, 9, 2, 2], [22, 9, 2, 2],
  ]);
  const recoiling = inked("body", [[5, 3, 22, 15]]);

  return [
    ...hold([...recoiling, ...squeezed], 3),
    ...hold([nearBody, ...squeezed], 4),
    ...hold([nearBody, ...beaming], 14),
    ...hold(NEAR_GLASS, 3),
  ];
}

// Bows so low that its eyes don't show, then springs up among sparks.
function takeABow() {
  const bowing = bit({ width: 12, height: 5, eyes: "hidden" });
  const showingOff = [...bit({ eyes: "happy" }), ...SPARKS];
  return [
    crouched("happy"),
    ...hold(bowing, 6),
    crouched("shut"),
    [...bit({ lift: 2, eyes: "happy" }), ...SPARKS],
    ...hold([...bit({ lift: 3, eyes: "happy" }), ...SPARKS], 2),
    ...hold(showingOff, 5),
    ...hold(bit({ eyes: "happy" }), 2),
  ];
}

// Looks up from its laptop, waves and gets back to work.
function waveHello() {
  const armUp = atLaptop({ eyes: "happy", arms: ARMS.raised });
  const armDown = atLaptop({ eyes: "happy", arms: ARMS.level });
  const wave = [...hold(armUp, 2), ...hold(armDown, 2)];
  return [
    ...hold(atLaptop({ eyes: "atYou", arms: ARMS.level }), 3),
    ...wave, ...wave, ...wave,
    ...hold(atLaptop({ eyes: "focused", arms: ARMS.level }), 2),
  ];
}

// A glance, then it shoos you off with its eyes shut: no time.
function shooAway() {
  const sweating = inked("sweat", [[24, 5.5, 1, 1.5]]);
  const armUp = [...atLaptop({ eyes: "shut", arms: ARMS.raised }), ...sweating];
  const armDown = atLaptop({ eyes: "shut", arms: ARMS.nearTaps, dip: 0.5 });
  const shoo = [armUp, armUp, armDown];
  return [
    ...hold([...atLaptop({ eyes: "atYou", arms: ARMS.level }), ...sweating], 4),
    ...shoo, ...shoo, ...shoo, ...shoo,
    atLaptop({ eyes: "focused", arms: ARMS.level }),
  ];
}

// Jumps out of its skin: the laptop flies up, keys and all, and it slams it
// back down.
function fumbleLaptop() {
  const fumbling = (laptopLift) => [
    ...atLaptop({ eyes: "wide", arms: ARMS.raised, laptopLift }),
    ...inked("laptop", [[4, 11 - laptopLift, 1, 1], [12, 9 - laptopLift, 1, 1]]),
    ...inked("sweat", [[25, 8 - laptopLift / 2, 1, 1.5], [27, 9 - laptopLift / 2, 1, 1.5]]),
  ];
  const slam = atLaptop({ eyes: "shut", arms: ARMS.nearTaps, dip: 1.5, laptopLift: 0.5 });
  return [
    ...[1, 3, 5, 6, 6, 6, 5, 3, 1].map(fumbling),
    ...hold(slam, 3),
    ...hold(atLaptop({ eyes: "atYou", arms: ARMS.level }), 4),
  ];
}

// Jolts up, looks around for who did that, yawns and sits back down.
function wakeWithAStart() {
  const lookingLeft = turned({ x: BODY_X, eyes: "atYou" });
  const lookingRight = mirrored(lookingLeft, STAGE_COLUMNS);
  return [
    ...hold(bit({ feet: 0, eyes: "oneOpen" }), 2),
    ...hold(bit({ lift: 3, feet: 2, eyes: "wide" }), 2),
    ...hold(bit({ eyes: "wide" }), 3),
    ...hold(lookingLeft, 5),
    ...hold(lookingRight, 5),
    ...hold(yawning(), 6),
    ...hold(bit({ feet: 0, eyes: "sleepy" }), 4),
    ...hold(bit({ feet: 0, eyes: "shut" }), 3),
  ];
}
