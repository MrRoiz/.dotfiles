---
name: herdr-app
description: Drive the Herdr app window with herdr-app — spaces, tabs, panes, layouts and mods. Use when asked to change what the Herdr window shows, or to open a space, tab or pane, with or without an agent in it.
---

# Herdr window (herdr-app)

Run `herdr-app --skill` and follow the guide it prints. It ships with the
installed Herdr app, so it always matches the `herdr-app` on this machine.
Running and coordinating programs belongs to the `herdr-core` skill.

## Start an agent

Don't copy the guide's `--argv '["claude"]'`: the app runs `--argv` in bash,
without the user's aliases, so the agent gets a bash shell and the wrong Claude
account. Launch every agent through zsh, in a space, tab or pane alike:

```sh
herdr-app do tab.new --space <id> --name "<name>" --folder <folder> \
  --argv '["zsh", "-ic", "export SHELL=/usr/bin/zsh; claude-work \"$@\"; exec zsh -i", "zsh"]' \
  --task "<first message or slash command>"
```

- **Agent:** the one the user names, inside the command string, where zsh
  expands aliases. The app appends the task as `"$@"`; `pane.split` and
  `terminal.open` take no `--task`, so add it as one more `--argv` item.
- **Claude account:** `claude-work` when the repo's main checkout (the first
  line of `git worktree list`) is under `~/Work`, else `claude`. A worktree's
  own folder doesn't tell; for a folder that holds several, ask one of them.
- **"This space"** is the one in `herdr-app ls` whose terminals include
  `$HC_TERMINAL_ID`; without `--space` the tab opens in the selected one.
- **No agent:** leave `--argv` out; the terminal is already zsh.
