// What every pixel-art sprite shares: rectangles on a grid whose edges stay
// sharp, and frames picked by the clock. A view re-renders on each new frame (see startSpriteClock in
// program-icon.js).
import { div } from "gpui-kit";

// The clock ticks every SPRITE_FRAME_MS; slower sprites hold a frame for
// several ticks.
export const SPRITE_FRAME_MS = 37;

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

// The frame a sprite is on now, its loop counted from `startedAt`. The same frame is the same object, so a clock
// can tell when the drawing changes.
export function currentFrame({ frames, frameMs, startedAt = 0 }) {
  const index = Math.floor((Date.now() - startedAt) / frameMs) % frames.length;
  return frames[index];
}
