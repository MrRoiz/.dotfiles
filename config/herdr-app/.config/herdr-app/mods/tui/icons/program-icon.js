// A program's icon (an agent harness's logo), for a program whose table
// entry has one: at text size, or `size` pixels when given. One-color glyphs
// are muted, the same in every view. Claude Code's mascot acts out the
// agent's status, a full line high by default so its moves show; `key` is its
// pane, so it acts the same in every view.
// While OpenCode works, a band of light slides across its glyph, the About
// logo's sheen in miniature.
import { div, svg, image } from "gpui-kit";
import { agents, theme } from "herdr";
import { cellMetrics } from "../cells.js";
import { clawdIcon, clawdWidth, spriteFrames } from "./clawd/clawd.js";
import { SPRITE_FRAME_MS } from "./pixel-art.js";

const CLAUDE_KEY = "claude";
const OPENCODE_KEY = "opencode";
const GLYPH_COLOR = "muted";
// The sheen is the theme's bright white, the ansi15 that the About logo's
// glint uses (ESC 97m). Its band is as wide a share of the icon as the
// About's is of the logo, leans at the About's 45 degrees, and slides there
// and back on a native loop, running past both edges so the glyph rests dark
// between glints. A dimmer halo, a band wide on each side, softens the core's
// edges so it reads as light.
const SHEEN_COLOR = "ansi15";
const SHEEN_BAND_RATIO = 0.15;
const SHEEN_MIN_BAND_PX = 2;
const SHEEN_HALO_OPACITY = 0.35;
const SHEEN_REST_BANDS = 4;
const SHEEN_PERIOD_MS = 3200;
// One slice of the band's lean: this many rows down, this many pixels left.
const SHEEN_SLICE_PX = 2;

export function programIcon({ program, status, key, size }) {
  const metrics = cellMetrics();
  if (isMascot(program)) return clawdIcon({ status, size: size ?? metrics.line, key });

  const iconSize = size ?? metrics.size;
  if (!program.tint) return image(program.icon).w(iconSize).h(iconSize).flex_none();

  const color = theme()[GLYPH_COLOR];
  const isShining = program.key === OPENCODE_KEY && status === "working";
  if (isShining) return sheenedIcon({ icon: program.icon, color, size: iconSize, key });
  return svg(program.icon).size(iconSize).flex_none().text_color(color);
}

// The glyph, and lit copies of it seen through a band of light: a dim halo
// with a bright core over it. The band is a stack of row slices, `lean`
// pixels further left at the bottom than at the top.
function sheenedIcon({ icon, color, size, key }) {
  const band = Math.max(SHEEN_MIN_BAND_PX, Math.round(size * SHEEN_BAND_RATIO));
  const slices = Math.ceil(size / SHEEN_SLICE_PX);
  const lean = (slices - 1) * SHEEN_SLICE_PX;
  const halo = band;
  const rest = band * SHEEN_REST_BANDS;
  const litColor = theme()[SHEEN_COLOR];
  const layers = [
    { name: "halo", offset: -halo, width: band + halo * 2, opacity: SHEEN_HALO_OPACITY },
    { name: "core", offset: 0, width: band, opacity: 1 },
  ];

  // The top slice's core travels from where the whole band, halo included, is
  // off the left edge (the top slice just past it, the lower ones further
  // out) to where it is off the right edge (the bottom slice just past it, so
  // the top one a lean further), plus the rest on both sides.
  const first = -band - halo - rest;
  const last = size + lean + halo + rest;

  const glints = [];
  for (const layer of layers) {
    for (let row = 0; row < slices; row++) {
      const top = row * SHEEN_SLICE_PX;
      const shift = layer.offset - top;
      glints.push(bandSlice({
        icon,
        size,
        litColor,
        id: `sheen-${layer.name}-${key}-${row}`,
        top,
        height: Math.min(SHEEN_SLICE_PX, size - top),
        width: layer.width,
        opacity: layer.opacity,
        from: first + shift,
        to: last + shift,
      }));
    }
  }

  return div()
    .relative()
    .flex_none()
    .w(size)
    .h(size)
    .child(svg(icon).absolute().size(size).text_color(color))
    .children(glints);
}

// One slice of a band: a clipping window swung from `from` to `to` on a native
// loop, over a lit copy of the glyph swung the other way by the same amount,
// so the copy stays on the glyph's box and only the window's share is lit.
function bandSlice({ icon, size, litColor, id, top, height, width, opacity, from, to }) {
  const sweep = { period: SHEEN_PERIOD_MS, easing: "linear" };
  const lit = svg(icon)
    .id(`${id}-icon`)
    .absolute()
    .size(size)
    .top(-top)
    .left(-from)
    .text_color(litColor)
    .loop("left", { ...sweep, from: -from, to: -to });

  return div()
    .id(`${id}-window`)
    .absolute()
    .top(top)
    .left(from)
    .w(width)
    .h(height)
    .opacity(opacity)
    .overflow_hidden()
    .loop("left", { ...sweep, from, to })
    .child(lit);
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
// whenever a Claude Code mascot, or a sprite of the view's own, moves to its
// next frame, and stays idle otherwise. `ownFrames` returns the frames the
// view's own sprites are on now.
export function startSpriteClock(cx, ownFrames) {
  let shownFrames = [];
  cx.timer.every(SPRITE_FRAME_MS, (cx) => {
    const frames = [...claudeSpriteFrames(), ...ownFrames()];
    const hasMoved = frames.length !== shownFrames.length
      || frames.some((frame, index) => frame !== shownFrames[index]);
    shownFrames = frames;
    if (hasMoved) cx.notify();
  });
}

// The sprite frame each Claude Code agent is on now.
function claudeSpriteFrames() {
  const mascots = agents()
    .filter((agent) => isMascot(agent.program))
    .map(({ status, pane }) => ({ status, key: pane }));
  return spriteFrames(mascots);
}
