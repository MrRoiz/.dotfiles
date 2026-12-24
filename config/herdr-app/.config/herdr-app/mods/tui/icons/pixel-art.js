// What every pixel-art sprite shares: rectangles on a grid whose edges stay
// sharp, inks for the shapes of a frame, and frames picked by the clock. A view
// re-renders on each new frame (startSpriteClock).
import { div } from "gpui-kit";

// The clock ticks every SPRITE_FRAME_MS; slower sprites hold a frame for
// several ticks.
export const SPRITE_FRAME_MS = 37;
// A mascot's frame as it moves from one pose to the next.
export const QUICK_FRAME_MS = SPRITE_FRAME_MS * 2;

// A grid rectangle, [x, y, width, height], at `scale` screen pixels per grid
// pixel. Its edges snap to whole screen pixels, so parts of a grid pixel stay
// sharp too.
export function gridRect({ shape, scale, color }) {
  const [x, y, width, height] = shape;
  const left = Math.round(x * scale);
  const top = Math.round(y * scale);
  const right = Math.round((x + width) * scale);
  const bottom = Math.round((y + height) * scale);

  return div()
    .absolute()
    .left(left)
    .top(top)
    .w(right - left)
    .h(bottom - top)
    .bg(color);
}

// Shapes with the ink each is drawn in; a frame is a list of them.
export function inked(ink, shapes) {
  return shapes.map((shape) => ({ shape, ink }));
}

// The frame, on a grid `columns` wide, the other way round, left for right.
export function mirrored(frame, columns) {
  return frame.map(({ shape: [x, y, width, height], ink }) => (
    { shape: [columns - x - width, y, width, height], ink }
  ));
}

// The frame moved by `columns` to the right and `rows` down.
export function shifted(frame, columns, rows = 0) {
  return frame.map(({ shape: [x, y, width, height], ink }) => (
    { shape: [x + columns, y + rows, width, height], ink }
  ));
}

// A frame held for `count` turns.
export function hold(frame, count) {
  return Array(count).fill(frame);
}

// The frame a sprite is on now, its loop counted from `startedAt`. The same
// frame is the same object, so a clock can tell when the drawing changes.
export function currentFrame({ frames, frameMs, startedAt = 0 }) {
  const index = Math.floor((Date.now() - startedAt) / frameMs) % frames.length;
  return frames[index];
}

// A view with sprites calls this once from init: it re-renders whenever one of
// them moves to its next frame, and stays idle otherwise. `currentFrames`
// returns the frames they are on now.
export function startSpriteClock(cx, currentFrames) {
  let shownFrames = [];
  cx.timer.every(SPRITE_FRAME_MS, (cx) => {
    const frames = currentFrames();
    const hasMoved = frames.length !== shownFrames.length
      || frames.some((frame, index) => frame !== shownFrames[index]);
    shownFrames = frames;
    if (hasMoved) cx.notify();
  });
}
