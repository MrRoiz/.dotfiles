# AGENTS.md

Personal Omarchy dotfiles for `MrRoiz`, managed with **GNU Stow** and pushed to
`github.com:MrRoiz/.dotfiles` (`main`). No test, lint or CI tooling exists;
commits use Conventional Commits. `README.md` covers what the installer does
and the audio helpers (headset mic, HDMI).

## Rules

- **Follow the selected Omarchy theme.** Never hardcode a palette or vendor an
  off-theme named theme: configs reference the active theme (ANSI names in
  terminals, theme variables where an app has them) so `omarchy theme set`
  re-themes everything. If an app only has named themes, map it to the active
  one; if a gap can't be closed, leave a note instead of fixed values.
- **Change the machine only through this repo.** Reading outside `~/.dotfiles`
  is fine; modifying anything outside it needs the dev's approval. Apply
  changes by adding them here and stowing or installing. When only a machine
  change can settle a question, ask first (what you'd change, what it proves);
  once approved, record the exact initial state, make the smallest change,
  restore it, check the restore against the record and say what you restored.
- **Bugs and gaps:** before calling something an Omarchy bug, run the
  `validate-gap` skill (reproduce, rule out our overrides, search upstream).
  Real bugs go in `KNOWN-GAPS.md` with their upstream ref and closing
  condition; `gap-watch` retires workarounds once the fix is in stable. Ask
  before filing upstream, removing a workaround or changing config during
  validation.

## Layout

- `scripts/omarchy.sh` — the only installer, self-contained and idempotent.
  Packages come from the Arch repos and the Omarchy package repo through
  `omarchy-pkg-add`.
- `config/<pkg>/` — one Stow package per app, mirroring `$HOME`. The installer
  stows `STOW_PACKAGES`; `restow` also knows the separate ones (`hypr`,
  `wireplumber`, `alsa-card-profile`).
- `templates/<app>/` — settings merged into files an app rewrites itself (not
  stowed): `templates/claude/settings.json`, `templates/herdr-app/settings.json`.
  `templates/chromium/zz-theme.json` is the exception: the installer copies it
  to `/etc` as root, and `refresh-templates` doesn't touch it.
- `agent/` — instructions and skills shared by Claude Code and OpenCode (see
  [Agents](#agents)). `.agents/skills/` holds this repo's own skills, read by
  Claude Code through the `.claude/skills` symlink.
- `zsh/` — sourced after the omarchy-zsh template; `setup.sh` chains aliases
  and functions, adds `zsh-autosuggestions` (`fg=8`, follows the theme) and
  re-inits `try` under `~/Projects/tries`. No oh-my-zsh or p10k.

## Commands

- Install / re-run: `~/.dotfiles/scripts/omarchy.sh`
- Restow: `restow` (all packages) or `restow <pkg>...`. Never a bare
  `stow --restow`: `restow` clears the live files partial packages own and
  keeps Omarchy's folders real (see [Stow](#stow)).
- Templates: `refresh-templates` after editing `templates/`.
- Menu extension: `omarchy menu refresh` after editing `omarchy-menu.jsonc`
  (the symlink isn't watched).
- Hyprland: `hyprctl reload && hyprctl configerrors` after editing `config/hypr`.
- Herdr mod: `herdr-app check ~/.config/herdr-app/mods/tui`, then
  `herdr-app do layout.switch --name main` and back to `tui` (mods don't
  hot-reload through the symlink). `herdr-app status` lists errors,
  `herdr-app shot <file>.png` captures the window.
- Notify: `omarchy-ntfy send "Title" "Body"` (channel in the untracked
  `~/.config/ntfy-sender/config.json`).
- JSON check: `python3 -c "import json;json.load(open('<file>'))"`

## Stow

- `~/.config/<app>` is usually a symlink into the repo, so tools that write
  there write into the repo.
- `omarchy-themes`, `omarchy-menu`, `hunk` and `chromium-theme` link into
  `~/.config/omarchy`, which Omarchy owns: `omarchy.sh` and `restow` create
  `themes/`, `extensions/` and `themed/` first so Stow descends instead of
  folding the folder into the repo. `hunk`'s `config.toml` and
  `chromium-theme`'s `manifest.json` link to files Omarchy renders from their
  templates, so they resolve only once a theme is set (the installer refreshes).
- `herdr-app` links single files into `~/.config/herdr-app`, where the app
  keeps state: `keys.json`, `layouts/tui.json` + `tui.svg`, and `mods/tui/`
  (a folder link). It is never wiped
  (`is_whole_folder_package` excludes it); `layouts/` and `mods/` are created
  first and Omarchy's plain `keys.json` is removed so ours links. Not
  `--no-folding`: the app refuses a mod whose files link outside its folder.
  The app writes `jsconfig.json` and `*.d.ts` into mod folders (ignored).
- `opencode`: only `opencode.json`, `cli.json` and `agents/` are tracked; the
  rest is generated (ignored).

## Herdr app

- `herdr-app` and `herdr-core` come from the Omarchy package repo (updated by
  `omarchy update`). They replace the herdr TUI, which the installer leaves
  for the dev to remove. `SUPER + CTRL + RETURN` opens the app.
- herdr-core starts terminals in zsh (`shell` in `config.toml`): bash's
  exec-zsh drop-in only fires at `SHLVL 1`.
- `keys.json` replaces the whole keymap: only the `tui` prefix (`ctrl-b`),
  copy/paste and Herdr's default zoom keys (`ctrl-=`/`ctrl--`/`ctrl-0`), so
  every other key reaches the terminal's program.
- Look: the `tui` layout uses `"theme": "omarchy"` (regenerated on theme
  change); fonts match kitty via `templates/herdr-app/settings.json`, and the
  22 px tab bar block in `layouts/tui.json` is one line at that font size.
  `looknfeel.lua` gives the window 0.9 opacity (the app ignores blur).
- Notifications show in the app through Herdr's default `toast` mod (the
  layout sets no `"toast"`).
- `mods/tui/` draws the layout like the herdr TUI. `main.js` declares the
  pattern: `VIEWS`, one per part (sidebar, tab bar, prefix mode and overlays).
  The sidebar (`sidebar.js`) is one box per space, its name and tab count
  set into the border, with its agents inside, or its terminal when it has none.
  An agent is named by its pane or tab when someone named it, else by its title
  (without the ticket number its space starts with). Under the agents,
  `pull-requests/` lists the PR of each branch checked out in the space's
  terminal folders (or in the repos directly inside one), asked through `gh`
  once a minute for every space, and when one of its agents stops working. In
  the room left under the spaces, `bit/`
  draws Bit, the mascot, in a nested view so its frames don't redraw the whole
  sidebar: `mood.js` picks the most urgent state among all
  agents (needs you, finished, working, idle; it works harder with 3 and with 5
  agents at work), `poses.js` loops it,
  `transitions.js` moves into and out of each pose through one plain stance,
  `reactions.js` answers a click in each pose (which also goes to the agent that
  waits for you), `outbursts/` has one show per pose for five quick clicks or
  more (`click-streak.js`), and `body.js`, `effects.js` and `motion.js` are the
  drawing and moves they share. Bit runs over the sidebar's whole width, and what
  points at the waiting agent points down at its name in the bar. Claude's mascot
  acts the same way beside each Claude agent (`icons/clawd/`); `icons/acting.js`
  plays both. In the sidebar each one is a nested view too (`icons/mascots.js`):
  the app drops a tooltip when the view under the pointer redraws.
  It shrinks and then hides as the spaces fill the sidebar, and hides when there
  are no agents. Prefix keys are
  listed once in
  `prefix/actions.js`; overlays live in `goto/`, `prompts/`, `search/` and
  `prefix/keybinds.js`, framed by `dialog.js` and opened by `overlay.js`.
  `prefix+c` asks for the new tab's name; the tab bar shows a tab nobody named
  as the program it runs.
  Colors are `theme()` names only (`DESTRUCTIVE_COLOR` in `cells.js` for
  closes); the one exception is Claude's mascot, `CLAWD_COLOR` in
  `icons/clawd/clawd.js`.
- Mod API limits: the app interrupts a script that runs too long (search reads
  `terminalRows` in chunks), its find bar takes no input from mods, there's no
  in-app drag source (`reorder.js` tracks the pointer), layout `colors`
  take hex only, and an `on_click` can get lost when its view redraws during
  the click: views with mascots use `onClick` from `clicks.js`.

## Agents

- `agent/instructions/` — global rules, one file per concern, loaded every
  session. OpenCode reads them via `instructions` in `opencode.json`; Claude
  Code imports them from `~/.agents/AGENTS.md` (`config/agents`), which
  `omarchy-agent-instructions` links to `~/.claude/CLAUDE.md` (run by the
  installer and `restow agents`). A new file goes in both loaders; each rule
  lives in one file only.
- `agent/skills/` — shared skills. `herdr-core`, `herdr-app` and `hunk-review`
  only point at the guides their apps print (`hc --skill`, `herdr-app --skill`,
  `hunk skill show hunk-review`), so they follow the apps' updates.
  OpenCode reads the folder via `skills`; Claude Code needs a link per skill
  in `config/claude/.claude/skills/`. Skills lean on the global rules and keep
  `description` short.
- Skills from other repos go in `AGENT_SKILLS` in `scripts/omarchy.sh`
  (`"<skill> <owner/repo> <commit>"`, none now); `install_agent_skills` adds
  them to every harness in `AGENT_HARNESSES` (add a new harness there) with
  the skills CLI pinned in `SKILLS_CLI_VERSION`. Read a skill at its commit
  before adding or bumping it.
- `~/.claude/settings.json` is untracked (Claude rewrites it);
  `templates/claude/settings.json` holds the managed keys (status line, output
  style, no commit/PR attribution, secret-path deny list). The merge replaces
  arrays, so its `permissions.deny` is the whole list. OpenCode's `permissions`
  mirror the same secret paths: change both. Claude's deny beats allow, so it
  lists the secret `.env.*` variants to keep `.env.example` readable.
- Status line: `config/claude/.claude/statusline.sh` (ANSI names only). Its
  plan segment reads `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/.credentials.json`,
  so `claude-work` shows its own plan.

## Other gotchas

- The login shell is bash, which `exec`s zsh through `omarchy-setup-zsh`.
  Don't `chsh` (omacom/omarchy discussion #2495).
- `spotify-flags.conf` pins `--ozone-platform=wayland`: Spotify 1.3.4.258's
  libcef segfaults its GPU helper otherwise. Drop it once a fixed build ships.
- `megacmd` updates only through MEGA's `[DEB_Arch_Extra]` repo in
  `/etc/pacman.conf`, which this repo doesn't manage; without it the
  `pacman -U` install is foreign and never updates.
- Git: work email lives in the untracked `~/.config/git/work`, included only
  under `~/Work` (`setup_work_git_identity`); personal code is in `~/Projects`.

## Theme and keys

- kitty includes Omarchy's generated `kitty.conf`; starship uses ANSI names;
  Hunk's config is an Omarchy template (`hunk` package, see `KNOWN-GAPS.md`);
  bar, notifications, launcher, lock screen and GTK are themed by Omarchy.
- Chromium's colors are a theme extension (`chromium-theme`): Omarchy renders
  `themed/chromium-theme.json.tpl` and `~/.config/chromium-theme/manifest.json`
  links to the result. Chromium reads it at start, so restart it after a theme
  change. `setup_chromium_theme` adds the folder to `--load-extension` in the
  untracked `~/.config/chromium-flags.conf` and blanks Omarchy's
  `BrowserThemeColor` policy with `zz-theme.json`: that policy beats any theme
  and takes one color, which Chromium lightens to gray or blue.
- `omarchy-themes` adds **Nightfall** (Ayu Dark with Ayu's blue as accent,
  matching rnvim): `colors.toml` is the palette, the first background by name
  is the selector tile.
- `config/hypr/.config/hypr/bindings.lua`: `SUPER + H/J/K/L` focus,
  `+ SHIFT` swap; the defaults they displaced moved to `SUPER + ALT + J`
  (split), `SUPER + CTRL + SHIFT + K` (keybindings), `SUPER + ALT + L`
  (layout). `SUPER + SHIFT + C` screenshots (no PRINT key),
  `SUPER + SHIFT + S` sends to the scratchpad, `SUPER + CTRL + RETURN` opens
  Herdr.
- Hunk: `-` marks the selected file viewed and collapses it to one row per
  hunk; `-` again expands it. The files pane is replaced by one with a
  progress bar and "Not viewed" / "Viewed" groups, each a folder tree (no
  filter or note badges). `F` moves through its files and folders with
  `j`/`k`/`g`/`G`; `-` there toggles the file or whole folder under the
  cursor and moves on; `Enter`, `l` or `Esc` go back to the diff. `/`, `n`
  and `p` are a copy of Hunk's search that skips viewed files, `Esc` ends it
  (`viewed/search/`; `search.ts` and `session.ts` are Hunk v0.25.0's,
  refresh them when Hunk's search changes). Both
  live in the `hunk` package's `extensions/viewed/`, loaded from
  `~/.config/hunk/extensions/`. Session-only; a file whose diff changes
  expands again. The template binds `h`/`l` (`H`/`L` fast) to scroll the
  diff sideways, moving line numbers to `#`, `Tab`/`Shift+Tab` to the
  next/previous file (unbinding Tab's focus switch), and `y`/`Y`/`v` to
  `extensions/claude-reference.ts`: `y` copies a Claude Code reference
  through `wl-copy` (`@path:42`, `@path:10-14` for a visual selection, the
  hunk's lines when no line is current) and `Y` the selected code; `v` runs
  through it to record where a selection starts.
