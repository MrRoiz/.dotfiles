// What Bit does when you keep clicking it, by the pose it is in: a show of a few
// seconds, then it goes back to that pose. Each is a function that takes the room
// (roomColumns in bit.js) and draws the frames, QUICK_FRAME_MS each. The floor is
// the bar's top edge, and anything under it doesn't show.
// Extend: add a file here with one outburst and list it by its pose.
import { bootLaptop } from "./boot-laptop.js";
import { buildFortress } from "./build-fortress.js";
import { hammerArrow } from "./hammer-arrow.js";
import { launchFireworks } from "./launch-fireworks.js";
import { runForItsLife } from "./run-for-its-life.js";
import { sleepwalk } from "./sleepwalk.js";
import { throwExclamation } from "./throw-exclamation.js";

export const OUTBURSTS = {
  jumping: throwExclamation,
  panicking: hammerArrow,
  hopping: launchFireworks,
  typing: buildFortress,
  hurrying: runForItsLife,
  scrambling: bootLaptop,
  dozing: sleepwalk,
};
