// Clicks for what a mascot's frames keep redrawing. The app now and then drops
// an `on_click` when its view redraws between the press and the release, but
// always delivers both, so a click here is a release on the element that was
// pressed. `on_click` can come back once the app stops dropping it.

// The element pressed last, until its release or a press elsewhere.
let pressedId = null;

// Runs `handler(event, cx)` when `element`, identified by `id`, is clicked with
// the left button. The element can't have another left press handler.
export function onClick(element, { id, handler }) {
  return element
    .on_mouse_down("left", () => { pressedId = id; })
    .on_mouse_down_out(() => {
      if (pressedId === id) pressedId = null;
    })
    .on_mouse_up("left", (event, cx) => {
      const isClick = pressedId === id;
      pressedId = null;
      if (isClick) handler(event, cx);
    });
}
