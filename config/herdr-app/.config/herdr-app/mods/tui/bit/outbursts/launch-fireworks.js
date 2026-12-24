// Finished: fireworks go off all around while Bit hops along under them.
import { hold, inked } from "../../icons/pixel-art.js";
import { bit, crouched } from "../body.js";
import { ring } from "../effects.js";
import { countUp } from "../motion.js";

// Each rocket by where it bursts, how wide, and the frame it takes off on.
const ROCKETS = [
  { x: -5, y: 3, radius: 5, ink: "cheer", startsAt: 0 },
  { x: 37, y: 2, radius: 6, ink: "sweat", startsAt: 5 },
  { x: -14, y: 0, radius: 6, ink: "alert", startsAt: 10 },
  { x: 46, y: 1, radius: 6, ink: "cheer", startsAt: 14 },
  { x: 3, y: -2, radius: 6, ink: "sweat", startsAt: 18 },
  { x: 30, y: -2, radius: 6, ink: "alert", startsAt: 20 },
  { x: 16, y: 0, radius: 8, ink: "cheer", startsAt: 23 },
];
const RISING_FRAMES = 3;
// How much of its width a burst has reached, frame by frame.
const BURST_GROWTH = [0.3, 0.6, 0.85, 1, 1];
const BURST_DOTS = 8;
// Its middle goes out before its edge.
const INNER_BURST_FRAMES = 3;

const HOP_LIFTS = [2, 3, 4, 4, 3, 2, 0];
const SHOW_FRAMES = 36;

export function launchFireworks() {
  const show = countUp(SHOW_FRAMES).map((index) => {
    const lift = HOP_LIFTS[index % HOP_LIFTS.length];
    const hopping = lift ? bit({ lift, eyes: "happy" }) : crouched("happy");
    return [...ROCKETS.flatMap((rocket) => rocketAt(rocket, index)), ...hopping];
  });
  return [...show, ...hold(bit({ eyes: "happy" }), 4)];
}

function rocketAt({ x, y, radius, ink, startsAt }, index) {
  const age = index - startsAt;
  if (age < 0) return [];
  if (age < RISING_FRAMES) return inked(ink, [[x - 0.5, 15 - age * 5, 1, 2]]);

  const burstAge = age - RISING_FRAMES;
  if (burstAge >= BURST_GROWTH.length) return [];

  const reached = radius * BURST_GROWTH[burstAge];
  const burst = (size) => ring({ x, y, radius: size, ink, dots: BURST_DOTS });
  return [...burst(reached), ...(burstAge < INNER_BURST_FRAMES ? burst(reached / 2) : [])];
}
