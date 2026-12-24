// What Bit does when you click it, once, by the pose it is in; then it goes back
// to that pose. Each is a function that takes the room (roomColumns in bit.js) and
// draws the frames, QUICK_FRAME_MS each; it starts and ends near the pose's own
// stance (body.js), so it fits into the loop.
// Extend: every pose needs its reaction here.
import { hold, inked, mirrored, shifted } from "../icons/pixel-art.js";
import {
  ARMS,
  BODY_WIDTH,
  BODY_X,
  EXCLAMATION,
  STAGE_COLUMNS,
  atLaptop,
  bit,
  crouched,
  facing,
  turned,
  yawning,
} from "./body.js";
import { BESIDE_ARROW_COLUMNS, downArrow, dust, exclamation, pleading } from "./effects.js";
import { countUp, leap } from "./motion.js";
import { TRANSITIONS } from "./transitions.js";

export const REACTIONS = {
  jumping: jumpOnName,
  panicking: tapName,
  hopping: flip,
  typing: waveHello,
  hurrying: shooAway,
  scrambling: fumbleLaptop,
  dozing: wakeWithAStart,
};

// Leaps over to the name of who needs you, in the bar under it, and jumps up and
// down on it.
function jumpOnName({ nameX }) {
  const onName = (pose) => shifted(bit(pose), nameX - STAGE_COLUMNS / 2);
  const markOnName = (lift) => exclamation({ x: nameX + 11, bottom: 10 - lift });
  const markAlong = ({ x, lift }) => exclamation({ x: x + BODY_WIDTH + 6, bottom: 9 - lift });

  const landingX = nameX - BODY_WIDTH / 2;
  const there = leap({ from: BODY_X, to: landingX, height: 7, frameCount: 5 });
  const back = leap({ from: landingX, to: BODY_X, height: 5, frameCount: 4 });
  const withMark = (moment) => [...moment.frame, ...markAlong(moment)];

  const inTheAir = (lift) => onName({ lift, feet: 2, eyes: "wide" });
  const squashed = onName({ width: 13, height: 6, eyes: "shut" });
  const stomp = [
    [...inTheAir(3), ...markOnName(1)],
    ...hold([...inTheAir(5), ...markOnName(2)], 2),
    [...inTheAir(2), ...markOnName(1)],
    ...hold([...squashed, ...markOnName(0), ...dust({ x: nameX, age: 1 })], 2),
    [...onName({ eyes: "wide" }), ...markOnName(0), ...dust({ x: nameX, age: 3 })],
  ];

  return [
    ...hold([...crouched("open"), ...EXCLAMATION], 2),
    ...there.map(withMark),
    ...stomp, ...stomp, ...stomp,
    ...hold([...onName({ eyes: "wide" }), ...markOnName(0)], 3),
    ...back.map(withMark),
    ...hold([...bit({ eyes: "wide" }), ...EXCLAMATION], 3),
  ];
}

// Hops over beside the name, tosses its exclamation mark above it, and that
// turns into an arrow that taps the name, while Bit looks from it to you.
function tapName({ nameX }) {
  const besideX = nameX + BESIDE_ARROW_COLUMNS;
  const lookingAtName = (lift = 0) => (
    facing({ isRightward: false, x: besideX, lift, feet: lift > 1 ? 2 : 1, eyes: "wide" })
  );
  const lookingAtYou = (pose) => shifted(bit({ eyes: "wide", ...pose }), besideX - BODY_X);

  const middle = STAGE_COLUMNS / 2;
  const overHead = exclamation({ x: middle, bottom: 6 });
  const landing = [
    ...bit({ width: 12, height: 7, eyes: "wide" }),
    ...overHead,
    ...dust({ x: middle, age: 1 }),
  ];
  const there = leap({ from: BODY_X, to: besideX, height: 4, frameCount: 3 });
  const back = leap({ from: besideX, to: BODY_X, height: 3, frameCount: 2 });
  const toss = [[12, 1], [7, -2], [2, -2]].map(([columnsOff, bottom]) => (
    [...lookingAtName(), ...exclamation({ x: nameX + columnsOff, bottom })]
  ));

  const arrow = downArrow({ x: nameX, top: 7 });
  const tap = [
    ...hold([...lookingAtName(2), ...downArrow({ x: nameX, top: 2 })], 2),
    [...lookingAtName(1), ...downArrow({ x: nameX, top: 4 })],
    ...countUp(4).map((age) => {
      const isSquashed = age < 2;
      const pose = isSquashed ? { width: 11, height: 7 } : {};
      return [...dust({ x: nameX, age }), ...lookingAtYou(pose), ...arrow];
    }),
    [...lookingAtYou(), ...arrow],
  ];

  return [
    ...hold(landing, 2),
    ...hold([...bit({ eyes: "wide" }), ...overHead], 6),
    ...there.map(({ x, lift, frame }) => (
      [...frame, ...exclamation({ x: x + BODY_WIDTH / 2, bottom: 6 - lift })]
    )),
    ...toss,
    ...tap, ...tap, ...tap,
    ...hold([...lookingAtYou(), ...arrow], 4),
    ...back.map(({ frame }) => frame),
    ...hold(pleading(0), 3),
  ];
}

// The leap with a full spin it came in with.
function flip() {
  return TRANSITIONS.hopping.enter.frames;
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
