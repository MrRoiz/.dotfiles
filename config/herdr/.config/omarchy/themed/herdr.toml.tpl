# herdr's config.toml, rendered by `omarchy theme set` into
# ~/.local/state/omarchy/current/theme/herdr.toml. The theme-set hook
# hooks/theme-set.d/herdr links ~/.config/herdr/config.toml to it and reloads
# herdr, so herdr follows the Omarchy theme. Edit this file, not config.toml,
# then run `omarchy theme refresh`.
onboarding = false

[terminal]
# Start zsh directly. Bash's exec-zsh drop-in only fires at SHLVL 1, which a
# Herdr-spawned pane is not, so panes would otherwise run bash and lose
# zsh-syntax-highlighting.
default_shell = "/usr/bin/zsh"

[theme.custom]
# Every token comes from the active theme's colors.toml.

# Surfaces
panel_bg = "{{ background }}"             # tab bar, panels, overlays, modals
sidebar_bg = "{{ background }}"
surface_dim = "{{ dark_background }}"     # separators, scrollbar track
surface0 = "{{ selection }}"              # selected/focused items
surface1 = "{{ lighter_background }}"     # hover / drag
active_row_bg = "{{ selection }}"         # active workspace + focused agent row
selection_bg = "{{ lighter_background }}" # navigate-mode cursor row

# Text
text = "{{ foreground }}"
subtext0 = "{{ mix background foreground 65% }}" # subdued labels (workspace numbers)
overlay1 = "{{ dark_foreground }}"        # brighter overlay text
overlay0 = "{{ muted }}"                  # muted text, separators

# Accent + semantic roles. The accent also draws the focused pane border, so
# it is dimmed toward the background to keep that border calm.
accent = "{{ mix background accent 60% }}"
mauve = "{{ magenta }}"   # branch labels
green = "{{ green }}"     # idle
yellow = "{{ yellow }}"   # working
red = "{{ red }}"         # blocked / needs attention
blue = "{{ blue }}"       # unseen / finished
teal = "{{ cyan }}"       # done
peach = "{{ orange }}"    # interrupted / warning

[ui.sound]
enabled = true

[ui]
status_indicators = "symbols"
tab_bar_position = "bottom"

[ui.sidebar.agents]
rows = [["state_icon", "workspace"], ["terminal_title_stripped"], ["agent"]]

[ui.toast]
delivery = "terminal"
