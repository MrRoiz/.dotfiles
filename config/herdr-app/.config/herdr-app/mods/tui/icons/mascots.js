// The Claude agents' mascots, each in a small view of its own, so that a new
// frame redraws that mascot and not the view it sits in. The app drops a
// tooltip, or a hover, when the view under the pointer redraws, and mascots
// move several times a second.
import { View } from "gpui-kit";
import { clawdIcon } from "./clawd/clawd.js";
import { SPRITE_FRAME_MS } from "./pixel-art.js";
import { claudeSprites, programIcon } from "./program-icon.js";

export class Mascots {
  // `size` gives the pixels each is drawn high. Views can't be created during a
  // render, so the clock that moves them also creates them.
  constructor(cx, { size }) {
    this.size = size;
    this.shown = new Map();
    cx.timer.every(SPRITE_FRAME_MS, (cx) => this.tick(cx));
  }

  // The agent's icon: its mascot's view, or a plain icon for another harness
  // and for a mascot the clock has not reached yet.
  icon({ program, status, pane }) {
    const mascot = this.shown.get(pane);
    return mascot?.view ?? programIcon({ program, status, key: pane, size: this.size() });
  }

  tick(cx) {
    const sprites = claudeSprites();
    const hasForgotten = this.forgetAllBut(sprites.map(({ key }) => key));
    const added = sprites.filter((sprite) => this.show(sprite, cx));

    if (hasForgotten || added.length) cx.notify();
  }

  // Draws a mascot's new frame, if it has one, and says whether the mascot is new.
  show({ key, status, frame }, cx) {
    const size = this.size();
    const known = this.shown.get(key);
    if (known?.frame === frame && known.size === size) return false;

    const props = { key, status, size };
    const view = known?.view ?? cx.new(Mascot, props);
    known?.view.set_props(props);
    this.shown.set(key, { view, frame, size });
    return !known;
  }

  // Lets go of the mascots of agents that are gone, and says whether any was.
  forgetAllBut(keys) {
    const gone = [...this.shown.keys()].filter((key) => !keys.includes(key));
    for (const key of gone) {
      this.shown.get(key).view.release();
      this.shown.delete(key);
    }
    return gone.length > 0;
  }
}

class Mascot extends View {
  init(props) {
    this.update(props);
  }

  update(props) {
    this.mascot = props;
  }

  render() {
    return clawdIcon(this.mascot);
  }
}
