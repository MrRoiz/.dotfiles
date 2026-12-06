# AGENTS.md

Personal Omarchy dotfiles for `MrRoiz`, branched from a plain Arch + Hyprland
repo and now trimmed to the Omarchy setup only. Managed with **GNU Stow**,
pushed to `github.com:MrRoiz/.dotfiles` (`main`). No
test/lint/CI tooling exists in this repo.

## Project-wide look and feel (rule)

**The whole system follows the Omarchy theme selected on the machine** — bar, notifications, terminal, launcher, lock screen, session menu, GTK, window borders, prompt, … Do **not** hardcode a palette in these dotfiles and do **not** vendor an off-theme named theme (e.g. Catppuccin): configs that draw color must reference the active theme's colors (ANSI names for terminal output, theme variables where an app offers them) so `omarchy theme set` re-themes everything with no dotfiles change. If an app only offers named themes, map it to the active theme; if a gap cannot be closed now, leave a clear note rather than pinning fixed values. Consistency with the selected Omarchy theme beats per-app cleverness.

## Change boundaries (rule)

**All changes must be made through this dotfiles repo.** Read-only exploration outside `~/.dotfiles` is allowed. Do **not** modify anything outside `~/.dotfiles` without explicit approval from the dev; unapproved external modifications are never allowed. Apply external changes by adding them to the repo and Stowing/installing from here, not by editing the live path directly. When only a change to the machine can settle a question, ask first: say what you would change and what it would prove (the dev may run it themselves). Once approved, record the exact initial state (values, not intent: the active card profile and sink list, the unit's state, the file's contents), make the smallest change that answers the question, restore that state, check the restore against the record, and say what you restored. Work that leaves a profile, service or file different from how it started is not finished.

## Minimal diffs (rule)

Change only the lines the task requires; anything else is noise that slows review. Don't reformat, re-align, re-indent, re-wrap or re-order unrelated code, comments or whitespace, and don't commit whitespace-only churn (e.g. collapsing comment padding, sorting keys, "tidying" a block you did not need to touch). If you spot unrelated drift, leave it as-is and mention it.

## Gaps and bugs (rule)

- Known gaps against upstream Omarchy are tracked in `KNOWN-GAPS.md`; the `gap-watch` skill re-checks them and retires local workarounds once a fix lands in stable.
- When a possible bug comes up — in conversation or while working here — use the `validate-gap` skill before calling it a bug: confirm it reproduces, rule out this repo's own overrides, and check the Omarchy repos for an existing issue or PR. If it is a real bug, add it to `KNOWN-GAPS.md` with its upstream ref and the condition that closes it; if it is caused by our config, fix it here instead.
- Do not file an upstream issue, remove a workaround, or change a config during validation without asking first.

## How it is wired

- `scripts/omarchy.sh` — the only installer. Self-contained: it does
  not source other scripts.
- `config/<app>/.config/<app>/…` — one **Stow package per app**; the
  omarchy setup stows only the packages whose apps it installs (see
  `STOW_PACKAGES` in `omarchy.sh`).
- `agent/` — shared instructions and skills, kept once for both tools:
  - `agent/instructions/` — global instructions loaded into every session,
    one file per concern: `PRINCIPLES.md`, `ORGANIZATION.md`, `MODULARITY.md`,
    `PATTERNS.md`, `CONFIGURATION.md`, `CHANGES.md`, `GIT.md` (signing, 1Password),
    `NOTIFY.md` and `COMMUNICATION.md`. OpenCode loads them through
    `instructions` in `opencode.json`; Claude Code imports them from
    `~/.agents/AGENTS.md` (`config/agents` package), which Omarchy's
    `omarchy-agent-instructions` links to `~/.claude/CLAUDE.md` (and to
    OpenCode's `AGENTS.md`, git-ignored, which OpenCode reads besides
    `instructions`); the installer and `restow agents` run it. A rule that fits no file
    gets its own, added to both loaders. Keep them terse: each rule lives in
    one file and no other file restates it.
  - `agent/skills/` — shared skills: `polish`, `commit`, `solve-comments` and
    `solve-conflicts`.
    A skill relies on the global instructions instead of repeating them, and
    keeps its `description` short, since descriptions load every session.
    OpenCode loads the directory through
    `skills` in `opencode.json`; `config/claude` links each skill into
    `~/.claude/skills`, the only directory skills are read from. A new skill
    needs that link; project-only skills stay in `.agents/skills`, which Claude
    Code reads through the `.claude/skills` symlink.
- `templates/<app>/` — tracked settings the installer merges into files an
  app rewrites itself (not stowed), e.g. `templates/claude/settings.json`.
  `templates/herdr-app/settings.json` holds kitty's font, size (in pixels)
  and ligatures, copied by hand: change it with kitty.conf.
- `zsh/` — sourced by the Omarchy setup after the omarchy-zsh template.
  `setup.sh` chains the user's aliases / functions. The prompt is
  omarchy-zsh's starship and zsh-syntax-highlighting + history-search
  come from omarchy-zsh's zoptions; `zsh/setup.sh` adds dim history
  autosuggestions from the `zsh-autosuggestions` package (`fg=8`, so it
  follows the theme) and re-inits `try` under `~/Projects/tries`
  (omarchy-zsh uses `~/Work/tries`). p10k and oh-my-zsh are
  intentionally not used.

## Commands

- Install / re-run: `~/.dotfiles/scripts/omarchy.sh`
- Restow: `restow` for all managed packages (including `hypr`, `wireplumber`, `alsa-card-profile`, `starship`, `spotify`, `claude-desktop`, `omarchy-themes`, `omarchy-menu`, `herdr-app`, `herdr-core`, `claude` and `agents`), or `restow <pkg>...` for some, e.g. after adding or removing files. Use it instead of a bare `stow --restow`: it clears the live files the partial packages own and keeps `~/.config/omarchy/themes`, `extensions`, `~/.config/herdr-app` and `~/.agents` real directories.
- Templates: `refresh-templates` merges `templates/` into the live files (e.g. `~/.claude/settings.json`, `~/.config/herdr-app/settings.json`) after editing a template; the installer runs it too.
- Omarchy bar clock format: `omarchy-bar set omarchy.clock format "<Qt format>"`
- Menu extension: run `omarchy menu refresh` after editing `~/.config/omarchy/extensions/omarchy-menu.jsonc` (the Stow symlink is not watched through the repo).
- ntfy: `omarchy-ntfy show` prints the channel id; `omarchy-ntfy send "Title" "Body"` pushes a notification. The channel lives in `~/.config/ntfy-sender/config.json` (0600) and is never tracked in the repo.
- herdr: edit `config/herdr/.config/omarchy/themed/herdr.toml.tpl`, then `omarchy theme refresh` renders it into `~/.local/state/omarchy/current/theme/herdr.toml` (which `~/.config/herdr/config.toml` links to) and the theme-set hook reloads herdr; `herdr config check` validates the result.
- Herdr app: `herdr-app check ~/.config/herdr-app/mods/tui` after editing the `tui` mod, then `herdr-app do layout.switch --name main` and back to `tui`: the app does not hot-reload mods through the Stow symlink. `herdr-app status` lists errors; `herdr-app shot <file>.png` captures the window.
- Validate JSON/JSONC: `python3 -c "import json;json.load(open('<file>'))"`

## Keymaps

- Window focus: `SUPER + H/J/K/L`; swap: `SUPER + SHIFT + H/J/K/L`.
- Screenshots: `SUPER + SHIFT + C` (the 60% keyboard has no PRINT key).
- Remapped to free those keys:
  - `SUPER + J` toggle split -> `SUPER + ALT + J`
  - `SUPER + K` keybindings -> `SUPER + CTRL + SHIFT + K`
  - `SUPER + L` workspace layout -> `SUPER + ALT + L`
- Config: `config/hypr/.config/hypr/bindings.lua` (`hypr` stow package).

## Gotchas

- herdr comes from the Omarchy package, so `pacman -Syu` and `omarchy update`
  upgrade it; restart/reattach the client and server afterwards. It is not
  mise-managed (unlike aws-cli, gh, just, sops, terraform and terragrunt), so
  the client and server both run `/usr/bin/herdr`.
- Herdr panes start zsh via `terminal.default_shell`; bash's exec-zsh drop-in
  only fires at `SHLVL 1`, so panes would otherwise be bash and miss
  zsh-syntax-highlighting. The Herdr app's terminals come from herdr-core,
  which the `herdr-core` package points at zsh the same way (`shell` in
  `config.toml`, read when the core starts).
- The login shell on Omarchy is bash; zsh launches through the
  `omarchy-setup-zsh` drop-in (bash `exec`s zsh). Do not `chsh` to zsh
  — see https://github.com/omacom/omarchy/discussions/2495.
- `config/spotify/.config/spotify-flags.conf` pins `--ozone-platform=wayland`
  because Spotify 1.3.4.258's bundled libcef pairs `EGL_PLATFORM_WAYLAND_EXT`
  with an X11 `Display*`, segfaulting the GPU helper in
  `dri2_initialize_wayland` on every launch. Drop the flag once Spotify ships
  a fixed build (a native Wayland window also changes the class to `spotify`).
- `megacmd` is a pacman package from MEGA's own repo `[DEB_Arch_Extra]`
  (`https://mega.nz/linux/repo/Arch_Extra/$arch`), configured in
  `/etc/pacman.conf` — a machine-level change this repo does not manage.
  Because that repo provides it, `pacman -Syu` and `omarchy update` upgrade
  megacmd with the rest of the system, and it must not appear in `pacman -Qm`.
  `install_and_setup_mega` only downloads the tarball and runs `pacman -U`,
  which registers the package locally but adds no repo, so without the
  `[DEB_Arch_Extra]` entry the install is foreign and never updates.
- The Claude Code status line is `config/claude/.claude/statusline.sh`
  (ANSI color names only). `~/.claude/settings.json` stays untracked because
  Claude rewrites it; `refresh-templates` (run by the installer) merges
  `templates/claude/settings.json` into it (status line,
  Concise output style, secret-path deny list), so add managed keys there.
  The merge replaces arrays, so the template's `permissions.deny` is the whole
  list. OpenCode's `permissions` in `opencode.json` mirrors the same secret
  paths in its own format: change both together. Both let agents read and
  edit `.env.example`: OpenCode's last matching rule wins, so an allow
  follows its `*.env.*` deny, but Claude's deny always beats allow, so its
  template lists the secret `.env.*` variants instead. The plan segment reads
  the login's plan from `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/.credentials.json`,
  so `claude-work` shows its own; `oauthAccount` in `.claude.json` is not
  used because both logins share one person, so it caches the same profile.
- `config/opencode/.config/opencode/` — only `opencode.json` + `tui.json` are tracked. `package.json`, `package-lock.json`, `node_modules/`, `bun.lock` are **OpenCode-generated artifacts** (gitignored). Never commit them.
- `~/.config/<app>` is usually a **symlink into the repo** (Stow). Tools that copy into `~/.config` write *through* the symlink into the repo, so re-sourcing the affected tool picks the change up.
- The `omarchy-themes` and `omarchy-menu` packages stow into `~/.config/omarchy`, which Omarchy owns. `omarchy.sh` and `restow` create `~/.config/omarchy/themes` and `~/.config/omarchy/extensions` first so Stow descends into them instead of folding the whole directory into a repo symlink (which would make Omarchy write its own configs into the repo).
  The `herdr` package also stows into `~/.config/omarchy/themed` and
  `~/.config/omarchy/hooks/theme-set.d`; Omarchy creates both itself, so they
  are real directories before Stow runs.
- The `herdr-app` package stows single files into `~/.config/herdr-app`, where
  the Herdr desktop app keeps its own state and rewrites its shipped layouts
  and mods: `keys.json`, `layouts/tui.json` + `tui.svg`, and `mods/tui/` and
  `mods/system-toast/` (one folder link each). `omarchy.sh` and `restow` never wipe that folder
  (`is_whole_folder_package` excludes it) and create `layouts/` and `mods/`
  first, so Stow links only our files in them. Not `--no-folding`: the app
  refuses a mod whose files link outside its folder. They drop the plain
  `keys.json` Omarchy writes so Stow can link ours
  (`omarchy-refresh-herdr-app` leaves a link alone). `keys.json` replaces the
  app's whole keymap and binds only the `tui` layout's prefix (`ctrl-b`) and
  terminal copy/paste, so every other key reaches the terminal's program
  (nvim) and every command goes through the prefix. The app writes
  `jsconfig.json` and `*.d.ts` into every mod folder (ignored).
- `omarchy.sh`: the Arch repos and the Omarchy package repo are reached through `omarchy-pkg-add`; AUR packages are not installed by the script.
- Git identity: Omarchy sets the personal name and email in `~/.config/git/config`.
  `setup_work_git_identity` in `omarchy.sh` asks for a work email and writes it to
  the untracked `~/.config/git/work`, which the global config includes only for
  repos under `~/Work` (`includeIf gitdir`). Personal code lives in `~/Projects`.
- Commit style is Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`), as seen in `git log`.

## Colors

**Single source of truth: the Omarchy theme selected on the machine.** No
palette is defined in this repo, except the custom Nightfall theme below; configs
reference the active theme's colors.

- Terminal and prompt (kitty, starship) — kitty includes
  `~/.local/state/omarchy/current/theme/kitty.conf`, the palette Omarchy
  regenerates from the theme's `colors.toml`; starship uses ANSI color names
  only (`red`, `green`, `yellow`, `cyan`, `bright-black`, …), so both follow
  `omarchy theme set` with no dotfiles change.
- Bar, notifications, launcher, lock screen, GTK — themed by Omarchy itself;
  this setup only sets text/format options (e.g. the bar clock format), never
  colors.
- `omarchy-themes` (Stow package) installs a custom **Nightfall** theme at
  `~/.config/omarchy/themes/nightfall/` — Ayu Dark with the Ayu blue as accent
  instead of Ayu's orange, so it is not named Ayu. Its
  `colors.toml` defines the palette (bg `#0b0e14`, accent `#59c2ff`,
  matching `Shatur/neovim-ayu`'s ayu_dark body colours used by rnvim),
  and Omarchy generates every app's colors from it, so it remains the single
  source of truth. It ships two backgrounds:
  `backgrounds/e7ek7k-night-wreck.jpg` (1920x1080), first by name and so the
  tile the theme selector uses, and `backgrounds/yxrkm7-pink-lightning.png`
  (3840x2160); extra images can go in
  `~/.config/omarchy/backgrounds/nightfall/`.
- herdr — its config is an Omarchy template
  (`config/herdr/.config/omarchy/themed/herdr.toml.tpl`) whose `[theme.custom]`
  tokens come from the active `colors.toml`. `omarchy.sh` links
  `~/.config/herdr/config.toml` (untracked) to the rendered file once, and
  `hooks/theme-set.d/herdr` runs `omarchy-restart-herdr` on every theme change,
  since herdr does not watch its config. Its built-in `terminal` theme was too
  coarse: the 16 ANSI colours have no subtle panel or selection shades.
- Herdr app — the `tui` layout sets `"theme": "omarchy"`, the
  `themes/omarchy.json` Omarchy regenerates on every theme change, and the
  `tui` mod draws with `theme()` color names only; the one exception is
  Claude Code's mascot, drawn in the Claude logo's own `CLAWD_COLOR`
  (`mods/tui/icons/clawd.js`). Its fonts, size and ligatures match kitty's,
  set in `templates/herdr-app/settings.json`. The app draws an opaque window on
  Hyprland (`window_blur` and translucent theme colours had no effect), so
  `looknfeel.lua` gives the whole `herdr-app` window a fixed 0.9 opacity.
  Its notifications (an agent finished or needs you, every `notify()`) go to
  the desktop: the `tui` layout's `"toast": "system-toast"` picks
  `mods/system-toast/`, which sends each one with `notify-send` and runs its
  action (e.g. go to the agent) when it is clicked.
  The `tui` layout looks and works like the herdr TUI: `mods/tui/` draws the
  sidebar (spaces, agents), the bottom tab bar and the prefix mode (`ctrl-b`,
  bound in `keys.json`'s `layout:tui` section; herdr's default `[keys]`,
  listed once in `PREFIX_ACTIONS` in `prefix/actions.js`). Its overlays, the
  keybinds sheet (`prefix ?`, `prefix/keybinds.js`) and the goto navigator
  (`prefix g`, `goto/`), are parts of the same mod (`OVERLAY_VIEWS` in
  `main.js`) and draw their frame, search line and list with `dialog.js`;
  `overlay.js` opens and closes overlays. Program icons and Claude Code's
  mascot (its poses in `icons/clawd.js`, its grid in `icons/sprite.js`) live
  in `icons/`. The tab bar's layout block is a fixed 22 px
  (`layouts/tui.json`): one terminal line plus its border at the kitty font
  size, so change it with the font size.
