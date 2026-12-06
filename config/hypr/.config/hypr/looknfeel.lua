-- Change the default Omarchy look'n'feel.

-- Tighter window gaps (Omarchy defaults: gaps_in 5, gaps_out 10).
hl.config({
  general = {
    gaps_in = 2,
    gaps_out = 4,
  },
})

-- Omarchy dims every window slightly: focused 0.985 / inactive 0.96 (browsers
-- 1.0 / 0.985). Keep every window fully opaque instead.
o.window(".*", { opacity = "1 1" })

-- The Herdr app draws an opaque window on Hyprland, so it cannot make only its
-- background see-through as kitty does: the whole window gets this opacity.
o.window("^herdr-app$", { opacity = "0.9 0.9" })

-- 1Password floats and draws its own header, so the hyprbars titlebar over it
-- is a second one. Omarchy only exempts self-framed browsers.
if hl.plugin.hyprbars then
  o.window("^(1[pP]assword|com\\.onepassword\\.OnePassword)$", { ["hyprbars:no_bar"] = true })
end

-- Zen's Little Zen mini window for opened links (1.25b+) opens titled
-- "Little Zen" before its page title loads; float it like Arc's Little Arc,
-- wide and short.
o.window({ class = "zen", initial_title = "^Little Zen$" }, {
  float = true,
  size = { "(monitor_w*0.7)", "(monitor_h*0.75)" },
  center = true,
})

-- https://wiki.hypr.land/Configuring/Basics/Variables/#general
-- hl.config({
--   general = {
--     -- No gaps between windows or borders.
--     gaps_in = 0,
--     gaps_out = 0,
--     border_size = 0,
--
--     -- Change to niri-like side-scrolling layout.
--     layout = "scrolling",
--   },
-- })

-- https://wiki.hypr.land/Configuring/Basics/Variables/#decoration
-- hl.config({
--   decoration = {
--     -- Use round window corners.
--     rounding = 8,
--
--     -- Dim unfocused windows (0.0 = no dim, 1.0 = fully dimmed).
--     dim_inactive = true,
--     dim_strength = 0.15,
--   },
-- })

-- https://wiki.hypr.land/Configuring/Basics/Variables/#animations
-- hl.config({
--   animations = {
--     -- Disable all animations.
--     enabled = false,
--   },
-- })

-- https://wiki.hypr.land/Configuring/Basics/Variables/#layout
-- hl.config({
--   layout = {
--     -- Avoid overly wide single-window layouts on wide screens.
--     single_window_aspect_ratio = { 1, 1 },
--   },
-- })

-- https://wiki.hypr.land/Configuring/Layouts/Scrolling-Layout/
-- hl.config({
--   scrolling = {
--     -- See only one column per screen instead of two.
--     column_width = 0.97,
--   },
-- })

-- Opt another application in to Omarchy's standard transparency.
-- Find its class with: hyprctl clients
-- o.transparent_window("my-app")
-- o.transparent_window("my-app", "0.9 0.85") -- Custom active/inactive opacity.
