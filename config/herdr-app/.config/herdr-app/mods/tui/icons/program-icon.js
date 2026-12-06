// A program's icon (an agent harness's logo), for a program whose table
// entry has one: at text size, or `size` pixels when given. One-color glyphs
// take `color`. Claude Code's mascot acts out the agent's status, a full line
// high by default so its moves show; `key` names it uniquely in the view.
import { svg, image } from "gpui-kit";
import { agents } from "herdr";
import { cellMetrics } from "../cells.js";
import { clawdIcon, clawdWidth, spriteFrame, SPRITE_FRAME_MS } from "./clawd.js";

const CLAUDE_KEY = "claude";

export function programIcon({ program, color, status, key, size }) {
  const metrics = cellMetrics();
  if (isMascot(program)) return clawdIcon({ status, size: size ?? metrics.line, key });

  const iconSize = size ?? metrics.size;
  if (program.tint) return svg(program.icon).size(iconSize).flex_none().text_color(color);
  return image(program.icon).w(iconSize).h(iconSize).flex_none();
}

// Whether the program's icon is Claude Code's mascot.
export function isMascot(program) {
  return program?.key === CLAUDE_KEY;
}

// Whether a pane's program is an agent harness with an icon to show.
export function hasAgentIcon(program) {
  return Boolean(program?.agent && program.icon);
}

// The width that holds any program's icon drawn `size` pixels high, so the
// text beside a column of them lines up.
export function iconColumnWidth(size) {
  return Math.max(size, clawdWidth(size));
}

// A view that shows program icons calls this once from init: it re-renders
// whenever a Claude Code mascot moves to its sprite's next frame, and stays
// idle otherwise.
export function startSpriteClock(cx) {
  let shownFrames = [];
  cx.timer.every(SPRITE_FRAME_MS, (cx) => {
    const frames = claudeSpriteFrames();
    const hasMoved = frames.length !== shownFrames.length
      || frames.some((frame, index) => frame !== shownFrames[index]);
    shownFrames = frames;
    if (hasMoved) cx.notify();
  });
}

// The sprite frame each Claude Code agent is on now (null when still).
function claudeSpriteFrames() {
  return agents()
    .filter((agent) => isMascot(agent.program))
    .map((agent) => spriteFrame(agent.status));
}
