---
name: herdr-core
description: Run programs and coding agents in Herdr terminals that stay alive, with hc — start, read, message, wait on and clean them up. Use inside Herdr (HC_TERMINAL_ID is set) or when asked to run or coordinate agents in terminals.
---

# Herdr terminals (hc)

Run `hc --skill` and follow the manual it prints. It ships with the installed
herdr-core, so it always matches the `hc` on this machine. It is not `herdr`,
the older terminal multiplexer.

`hc run claude` also skips the user's aliases: pick the account and launch
through zsh as the `herdr-app` skill's "Start an agent" says, passing its
`--argv` items to `hc run` as arguments, with the task last.
