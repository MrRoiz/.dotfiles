# Hunk's whole config, rendered by Omarchy from the active theme into
# ~/.local/state/omarchy/current/theme/hunk.toml, which ~/.config/hunk/config.toml
# links to. Hunk's `terminal` theme only borrows the ANSI colours (see
# KNOWN-GAPS.md). Hunk reads this at startup: reopen it after a theme switch.
theme = "omarchy"
# F10 opens the menus; `M` shows the bar for the session.
menu_bar = false

# Vim-style sideways scrolling; shifted scrolls fast. Binding a command
# replaces its default keys, so the arrows are listed again, and line numbers
# move off `l` to `#`.
[keybindings]
"hunk.review.scrollCodeLeft" = ["h", "H", "left", "shift+left"]
"hunk.review.scrollCodeRight" = ["l", "L", "right", "shift+right"]
"hunk.view.toggleLineNumbers" = "#"
# Tab / Shift+Tab step through files instead of `.` / `,`; Tab no longer
# switches focus between the files pane and the filter.
"hunk.review.nextFile" = "tab"
"hunk.review.previousFile" = "shift+tab"
"hunk.app.toggleFocusArea" = false
# `y` copies a Claude Code reference, `Y` the code (selection or hunk), and
# `v` records where a selection starts (extensions/claude-reference.ts).
# Hunk's own copy and selection commands run through them.
"claude-reference.copyReference" = "y"
"claude-reference.copyContent" = "Y"
"claude-reference.startSelection" = "v"
# Content search that skips viewed files (extensions/viewed/search/).
"viewed.find" = "/"
"viewed.findNext" = "n"
"viewed.findPrevious" = "p"
"viewed.endSearch" = "escape"

[themes.omarchy]
base = "github-{{ mode }}-default"
label = "Omarchy"
background = "{{ background }}"
panel = "{{ background }}"
panelAlt = "{{ mix background foreground 6% }}"
border = "{{ selection_background }}"
accent = "{{ accent }}"
accentMuted = "{{ mix background accent 20% }}"
text = "{{ foreground }}"
muted = "{{ muted }}"
contextBg = "{{ background }}"
contextContentBg = "{{ background }}"
addedBg = "{{ mix background green 12% }}"
removedBg = "{{ mix background red 12% }}"
addedContentBg = "{{ mix background green 25% }}"
removedContentBg = "{{ mix background red 25% }}"
movedAddedBg = "{{ mix background blue 12% }}"
movedRemovedBg = "{{ mix background blue 12% }}"
addedSignColor = "{{ green }}"
removedSignColor = "{{ red }}"
lineNumberBg = "{{ background }}"
lineNumberFg = "{{ muted }}"
selectedHunk = "{{ mix background accent 15% }}"
badgeAdded = "{{ green }}"
badgeRemoved = "{{ red }}"
badgeNeutral = "{{ muted }}"
fileNew = "{{ green }}"
fileDeleted = "{{ red }}"
fileRenamed = "{{ cyan }}"
fileModified = "{{ yellow }}"
fileUntracked = "{{ green }}"
noteBorder = "{{ accent }}"
noteBackground = "{{ lighter_background }}"
noteTitleBackground = "{{ mix lighter_background accent 15% }}"
noteTitleText = "{{ foreground }}"

# The scopes Hunk's terminal theme colours from ANSI, plus the markdown ones
# github-*-default styles more specifically, so none of its colours leak in.
[themes.omarchy.syntax_scopes]
"source" = "{{ foreground }}"
"text" = "{{ foreground }}"
"comment" = "{{ muted }}"
"punctuation.definition.comment" = "{{ muted }}"
"keyword" = "{{ magenta }}"
"storage" = "{{ magenta }}"
"string" = "{{ green }}"
"punctuation.definition.string" = "{{ green }}"
"string.regexp" = "{{ cyan }}"
"constant.character.escape" = "{{ cyan }}"
"constant.numeric" = "{{ orange }}"
"constant.language" = "{{ orange }}"
"entity.name.function" = "{{ blue }}"
"support.function" = "{{ blue }}"
"markup.heading" = "{{ blue }}"
"markup.heading entity.name" = "{{ blue }}"
"punctuation.definition.heading" = "{{ blue }}"
"markup.inline.raw" = "{{ green }}"
"punctuation.definition.list.begin.markdown" = "{{ orange }}"
"entity.name.type" = "{{ yellow }}"
"entity.name.class" = "{{ yellow }}"
"support.type" = "{{ yellow }}"
"entity.other.attribute-name" = "{{ yellow }}"
"entity.name.tag" = "{{ red }}"
"variable.language" = "{{ red }}"
"markup.inserted" = "{{ green }}"
"markup.deleted" = "{{ red }}"
