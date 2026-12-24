// Pattern: State. A mascot is entering a pose, looping it, or leaving it. A new
// pose ends the loop; a move under way always plays to its end, so the mascot
// never skips from one stance to another.
import { currentFrame } from "./pixel-art.js";

export class Acting {
  // Both by pose name: `poses` its loop, `transitions` its `enter` and `leave`
  // moves. Each is a clip, { frames, frameMs }; a loop that must be left on its
  // last frame sets `endsAtRest`.
  constructor({ poses, transitions }) {
    this.poses = poses;
    this.transitions = transitions;
    this.pose = null;
  }

  // The frame the mascot is on now, on its way to `wantedPose` or already in it.
  frameFor(wantedPose) {
    if (this.pose === null) this.loop(wantedPose);
    if (this.phase === "looping" && this.pose !== wantedPose) this.changeTo(wantedPose);
    if (this.phase === "leaving" && this.isOver()) {
      this.pose = wantedPose;
      this.start({ phase: "entering", clip: this.transitions[wantedPose].enter });
    }
    if (this.phase === "entering" && this.isOver()) this.loop(this.pose);

    return this.frame();
  }

  // Straight into a pose of the same stance, else out of this one first.
  changeTo(pose) {
    const sharesStance = this.transitions[this.pose] === this.transitions[pose];
    if (sharesStance) {
      this.loop(pose);
    } else if (this.canLeave()) {
      this.start({ phase: "leaving", clip: this.transitions[this.pose].leave });
    }
  }

  loop(pose) {
    this.pose = pose;
    this.start({ phase: "looping", clip: this.poses[pose] });
  }

  // Starts on a whole frame of the shared clock, so its frames change
  // together with the other sprites' and add no redraws.
  start({ phase, clip }) {
    this.phase = phase;
    this.clip = clip;
    this.startedAt = Math.floor(Date.now() / clip.frameMs) * clip.frameMs;
  }

  frame() {
    return currentFrame({ ...this.clip, startedAt: this.startedAt });
  }

  isOver() {
    const { frames, frameMs } = this.clip;
    return Date.now() - this.startedAt >= frames.length * frameMs;
  }

  canLeave() {
    const { frames, endsAtRest } = this.clip;
    return !endsAtRest || this.frame() === frames.at(-1);
  }
}
