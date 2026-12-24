// Pattern: State. A mascot is entering a pose, looping it, reacting in it, or
// leaving it. A new pose ends the loop; a move under way always plays to its end,
// so the mascot never skips from one stance to another.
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

  // Takes a pose's loop drawn anew, as for a room of another size.
  redraw(pose, clip) {
    this.poses = { ...this.poses, [pose]: clip };
    if (this.pose === pose && this.isLooping()) this.loop(pose);
  }

  // The frame the mascot is on now, on its way to `wantedPose` or already in it.
  frameFor(wantedPose) {
    if (this.pose === null) this.loop(wantedPose);
    if (this.isLooping() && this.pose !== wantedPose) this.changeTo(wantedPose);
    if (this.phase === "leaving" && this.isOver()) {
      this.pose = wantedPose;
      this.start({ phase: "entering", clip: this.transitions[wantedPose].enter });
    }
    if (this.phase === "entering" && this.isOver()) this.loop(this.pose);
    if (this.isReacting() && this.isOver()) this.endReaction(wantedPose);

    return this.frame();
  }

  // Plays a clip once and at once, even mid-loop or over another reaction, so
  // that it answers a click; nothing while it moves between poses.
  react(clip) {
    if (!this.isLooping() && !this.isReacting()) return;
    this.start({ phase: "reacting", clip });
  }

  isLooping() {
    return this.phase === "looping";
  }

  isReacting() {
    return this.phase === "reacting";
  }

  endReaction(wantedPose) {
    if (this.pose === wantedPose) {
      this.loop(this.pose);
    } else {
      this.changeTo(wantedPose);
    }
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
