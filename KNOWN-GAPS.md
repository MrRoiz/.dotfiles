# Known gaps

Places where Omarchy and this setup disagree: gaps we patch locally, gaps we
accept, and local overrides that upstream may make unnecessary. Every entry
names the upstream change that closes it and what to do here once that change
ships.

Most rows track Omarchy; other upstreams (1Password, herdr-app) get a row too, and
`gap-status.sh` checks only the GitHub refs. Spotify's flags still live in
`AGENTS.md`.

Snapshot 2026-12-15: installed `omarchy 4.6.1-1` (stable, tag `v4.6.1`,
released 2026-12-10), latest prerelease `v4.6.0-rc2`.

| Gap | Local state | Upstream | Closes when |
| --- | --- | --- | --- |
| Headset microphone port | **patched** — `omarchy-headset-mic` service | #16529 (issue), #16633 (PR); #12489, #13758, #13775, #18725 are adjacent | Audio panel lists source ports as rows and keeps the headset port across replugs |
| HDMI/DP audio output | **patched** — combined analog+HDMI ACP profile (`alsa-card-profile` package) | #8789 (issue), #8820 (PR) | #8820 or equivalent ships in a stable release |
| Per-monitor workspaces | **port** — #16213 toggle in Lua + CLI + menu; bar half not ported | #16213 (open) | Stable ships the per-monitor workspace toggle |
| Screen-share cursor | **patched** — `cursor_mode = 2` in the `hypr` package's `xdph.conf` | #15577 (issue), #15580 (PR); #15690 closed in favour of #15580 | Stable ships `cursor_mode = 2` as the default and a browser share shows the pointer |
| Claude Desktop sign-in not saved | **patched** — `claude-desktop` package pins `--password-store=gnome-libsecret` | `omacom/omarchy-pkgs` issue 1303, PRs 2346 and 1387 (all open); #10005 is adjacent | The stable `claude-desktop` launcher pins the password store and `main.log` shows a non-`basic_text` backend without our flags file |
| Claude accounts share limits | **accepted** — no local code; Claude Desktop stays on the personal account (Main) | #23527 (issue); #15981, #16144 and #18681 are adjacent | Stable takes a Claude home's identity from its login, and both panel rows keep their own numbers after a Code session in a Desktop signed in to the other account |
| 1Password `.env` mount jams | **accepted** — toggle the destination off/on; `op run --environment` avoids it | 1Password community thread "Strange Issue with environments (failure)"; no tracked bug | A 1Password release notes a fix and the jam stops recurring here |
| Hunk ignores the Omarchy theme | **patched** — `hunk` package renders a full Hunk theme from an Omarchy template | #13518 relies on Hunk's `terminal` theme, which modem-dev/hunk#1195 made non-default and which borrows only the ANSI tints; #22617 (issue) | Omarchy themes Hunk's panels, text and accent from the palette, and Hunk matches the theme without ours |
| herdr-app floating terminal | **waiting** — not built; a first try was rolled back | herdrdev/herdr-app issue 781, PR 995 (open); issue 677 is adjacent | Stable herdr-app focuses a window's terminal from a command and `prefix+f` / `prefix+x` work without a click |

Re-check with the `gap-watch` skill or
`.agents/skills/gap-watch/scripts/gap-status.sh`; do not remove a local piece
on a version number alone — verify the behaviour on this machine first.

## Headset microphone port

The ALC256 exposes the internal mic and the headset mic as two ports of one
source. Omarchy's audio panel lists devices, not ports, so the headset mic has
no row to click, and WirePlumber falls back to the internal mic after a replug.

- Local patch: `config/wireplumber/.local/bin/omarchy-headset-mic` plus its
  user service. Installed by `setup_headset_mic` in `scripts/omarchy.sh`, and
  documented under "Headset microphone" in `README.md`.
- Upstream: #16529 tracks selecting input ports of one source; #16633 (open)
  is the fix: it lists source ports as rows and switches the port before
  setting the default, but its description says jack persistence across
  replugs is still untested. #12489 expands sink ports only, and #13758 asks
  to filter unplugged inputs; #13775 was closed, and #18725 (merged, in
  `v4.6.0`) does that filtering without adding port selection. #10985 implemented both sides
  but was closed as a duplicate of #7205, which only covered sinks.
- Closes when: the panel lists both ports of the single source, selecting the
  headset mic sticks, and a replug restores it without help.
- Removal: disable the service first
  (`systemctl --user disable --now omarchy-headset-mic.service`, then
  `systemctl --user daemon-reload`), delete the `wireplumber` stow package
  (helper script and unit), remove `setup_headset_mic`, its call, its comment,
  and the script header step from `scripts/omarchy.sh`, and remove every
  `wireplumber` entry from `restow`
  (the package list, the `want_wireplumber` variable and match, the `rm -f`
  block, and the service restart line). Then remove the README section and its
  installer and Layout mentions (including the `#headset-microphone` anchor),
  and the `restow` package list in `AGENTS.md`. Verify on the laptop that the
  panel switches ports and survives replugging.

## HDMI/DP audio output

The Intel HDA card exposes analog and HDMI as mutually exclusive profiles, so
activating one drops the other's sink. The panel lists live sinks only and has
no card-profile path (Quickshell 0.3.2 exposes nodes but no card or profile
type), and WirePlumber does not switch the profile (its ALSA monitor sets
`api.acp.auto-profile = false`; analog also outranks HDMI), so an attached
display has no HDMI sink to select.

- Local patch: `config/alsa-card-profile` provides the profile set ACP reads
  before `/usr/share` (`~/.config/alsa-card-profile/mixer/profile-sets/default.conf`).
  It re-includes the packaged set unchanged and adds one combined profile,
  `output:analog-stereo+output:hdmi-stereo+input:analog-stereo` (priority 7000),
  so both sinks exist at once and the stock panel lists both the display and
  the analog output. `setup_hdmi_audio` in `scripts/omarchy.sh` stows it,
  restarts WirePlumber (ACP reads the set when the card is created) and selects
  the combined profile once, because WirePlumber restores the stored analog
  profile over the higher-priority combined one. That selection is stored, so
  later boots restore it — confirmed live 2026-11-16: both sinks appear
  ("Built-in Audio Analog Stereo" and "... Digital Stereo (HDMI) [SAMSUNG]")
  and the combined profile comes back across a WirePlumber restart.
  Unplug/replug behaviour is still unverified; by its code the panel hides an
  output whose ports are all unavailable (`omarchy-audio-sink-availability`),
  so the HDMI row should vanish while no display is attached.
- Limits: the combined profile maps only the first HDMI PCM (`hdmi-output-0`,
  `aplay -l` device 3). A display on HDMI 1–3 (e.g. USB-C/DP) still needs
  `pactl set-card-profile <card> output:hdmi-stereo-extraN+input:analog-stereo`.
  The `.include` uses the packaged absolute path; ACP skips a missing include
  silently, so if PipeWire ever moves `/usr/share/alsa-card-profile`, the set
  would hold only this profile with undefined mappings and the card would
  likely fail to load (not tested; the path has been stable for years).
- Upstream: #8789 is the open enhancement; #8820 is the open fix and adds two
  `pactl`/`jq` helpers plus picker rows for inactive card outputs (Quickshell
  has no profile API, so the panel has to shell out). #14080 was closed as a
  duplicate of #8789, #14082 as a duplicate of #8820, and #10938 was closed
  unmerged.
- Closes when: a stable release's audio panel lists inactive card outputs,
  selecting one activates the profile, creates the sink, and moves streams.
- Removal: `cd ~/.dotfiles/config && stow --delete -t "$HOME"
  alsa-card-profile`, then `systemctl --user restart wireplumber` (the stored
  profile name disappears with the set, and WirePlumber falls back to analog;
  `pactl set-card-profile <card> output:analog-stereo+input:analog-stereo` makes
  it explicit). Delete the `alsa-card-profile` stow package, the
  `setup_hdmi_audio` function, its call and the header step in
  `scripts/omarchy.sh`, the `restow` package-list entry, the README section and
  its installer/Layout mentions, the `AGENTS.md` restow mention, and this row
  and section.
- Validate removal: `pactl list cards` must no longer offer
  `output:analog-stereo+output:hdmi-stereo+input:analog-stereo`, and
  `~/.local/state/wireplumber/default-profile` must not name it — run
  `pactl set-card-profile <card> output:analog-stereo+input:analog-stereo` once
  if it does, or pick any profile in the panel, which rewrites the entry.
  `~/.local/state/wireplumber/default-routes` keeps a
  `<card>:profile:output:analog-stereo+output:hdmi-stereo+input:analog-stereo`
  routes entry that no command rewrites; it is runtime state, not a workaround,
  and WirePlumber ignores routes for a profile that no longer exists. Then
  `grep -rn "alsa-card-profile\|alsa_card_profile\|hdmi_audio\|hdmi-audio\|analog + HDMI\|analog-stereo+output:hdmi-stereo" ~/.dotfiles`
  must return nothing: no leftover command, profile name, package, `restow`
  entry, installer function, call or header step, README link or doc line.
  (While this section still exists it matches itself, so run the grep after
  deleting it.)
  Verified live 2026-11-16: `stow --delete` plus a WirePlumber restart drops
  the profile and lands back on `output:analog-stereo+input:analog-stereo`
  with no other command; the dangling state entry is ignored, and restowing
  restores both sinks.

## Per-monitor workspaces

Omarchy 4.5 gives every monitor workspaces 1-10 of its own and renumbers
workspaces into those blocks whenever monitors change. The release has no
switch for it, so `Super + 1` means "the focused monitor's first workspace"
rather than global workspace 1.

- Local port: `config/hypr/.config/default/hypr/monitor-workspaces.lua` shadows
  the packaged module (bootstrap puts `~/.config/?.lua` ahead of
  `$OMARCHY_PATH/?.lua`). With
  `~/.local/state/omarchy/toggles/no-monitor-workspaces` absent it loads the
  packaged module unchanged; with the flag present it restores global ids and
  removes the block map so the stock bar falls back to global numbering.
  Disabling renames workspaces still on per-monitor ids into their global slot
  (12 becomes 2), so the bar label and `Super + 2` agree; turning it back on
  resumes reconciliation, which may renumber workspaces into their monitor
  blocks. Global mode also supplies `identities()`, which 4.6's monitor panel
  (`default/hypr/monitor-settings.lua`) calls once it has saved a choice; a
  new `o.workspaces` caller in a later release needs the same.
- Toggle: `config/bin/.local/bin/omarchy-toggle-monitor-workspaces [on|off]`,
  or _Setup → Workspaces → Per Monitor Workspaces_ in the menu. The `omarchy`
  dispatcher only scans its packaged bin directory, so `omarchy toggle
  monitor-workspaces` does not route until upstream ships the command; call the
  binary directly or use the menu.
- Not ported: the PR's `Workspaces.qml` global mode. In global mode the stock
  bar labels by monitor block, so ids above 10 show their local slot (12 appears
  as 2). The toggle avoids that by renumbering at disable time only, so a
  workspace created above 10 afterwards mislabels again: keep global workspaces
  in 1-10. The PR's second commit, "Keep actual workspace 10 labels in global
  mode", only corrects the id-10 row, so cloning that widget would not lift the
  limit on its own.
- Upstream: #16213 adds the toggle and bar mode, last updated 2026-11-04 with
  that label fix and two-monitor feedback on `v4.5.0-rc3` confirming the
  disabled path (global ids, no reconcile). It keeps existing ids when
  disabling, so the renumber step here is a local addition (#12978 and #7615 are
  the wider global-mode requests; both open).
- Closes when: a stable release ships the toggle and both modes in the stock
  bar, verified on this machine.
- Removal: delete the override module, the toggle command, and the two
  `setup.workspaces*` menu entries; drop this row and section; then
  `restow hypr bin omarchy-menu`, `omarchy menu refresh`, and `hyprctl reload`.
  The renumber-on-disable step is local and goes with the command; upstream
  keeps ids because its bar widget labels them truthfully, so do not port that
  step into the packaged command. Before relying on the packaged command, move
  any workspace still above 10 into 1-10 (upstream keeps ids), then `restow bin`
  so the old copy is gone.

## Screen-share cursor

Omarchy's `xdph.conf` leaves `screencopy:cursor_mode` unset, so
xdg-desktop-portal-hyprland keeps its default (hidden). Browsers and Electron
apps ask for a metadata cursor, which the portal does not advertise
(`AvailableCursorModes` is hidden|embedded), so they send no mode at all and
viewers never see the pointer.

- Local patch: `config/hypr/.config/hypr/xdph.conf` mirrors the shipped default
  and adds `cursor_mode = 2`; `stow_hypr_overrides` and `restow` remove the
  live file before stowing.
- Upstream: #15577 (open, `bug`) reports it; the fix is
  [#15580](https://github.com/omacom/omarchy/pull/15580) (open), which sets the
  same default plus a migration; #15690 was closed in favour of #15580. xdph
  1.4.1 added the option (hyprwm/xdg-desktop-portal-hyprland#373).
- Closes when: a stable release ships `cursor_mode = 2` as the default (#15580
  merged) and a browser share shows the pointer, verified on this machine.
- Removal: delete the repo `xdph.conf` and its two `rm -f` entries; then
  `rm ~/.config/hypr/xdph.conf` (the stow symlink) and
  `omarchy refresh config hypr/xdph.conf` to restore the shipped default as a
  real file (refresh uses `cp -f`, so the symlink must go first). Restart the
  portal and drop this row and section.
- Caveat: remote-desktop captures on Intel iGPUs can still hide the pointer for
  a different reason (#16622; `cursor:no_hardware_cursors = 1` fixes that one),
  so the cursor mode alone does not cover that path.

## Claude Desktop sign-in not saved

Claude Desktop (`claude-desktop` from the Omarchy package repo) bundles its own
Electron, which picks its safeStorage backend from `XDG_CURRENT_DESKTOP`.
Hyprland is not a desktop it recognises, so it falls back to `basic_text` even
though gnome-keyring is running and unlocked. Claude then keeps its OAuth
tokens only in memory and asks for a sign-in after a restart. Confirmed
2026-12-02 on 4.5.0-3 with `claude-desktop 6.28899.6-1`: all 21 starts in
`~/.config/Claude/logs/main.log` since 2026-10-26 log
`isEncryptionAvailable=false … (backend=basic_text)`, and the 09:20 start
logged `no persisted token cache found` before the login page. Omarchy pins
the same flag for browsers (migration `1784508556`, `chromium-flags.conf`) but
the packaged `/usr/bin/claude-desktop` launcher sets only the Ozone platform.

- Local patch: `config/claude-desktop/.config/claude-desktop-flags.conf`, which
  that launcher reads. It is stowed by `scripts/omarchy.sh` and `restow`.
- Not covered: the server-side `session_stale_relogin` re-login
  (anthropics/claude-code issue 80494) still happens with working storage.
- Upstream (`omacom/omarchy-pkgs`, so `gap-status.sh` needs
  `REPO=omacom/omarchy-pkgs` to check it): issue 1303 (open) is this bug; PRs
  2346 and 1387 (both open) add the flag to the launcher. PR 274, which first
  packaged the app with such a launcher, was closed unmerged. #10005 (open)
  reports the same gap for Electron apps beyond browsers.
- Closes when: the installed stable `/usr/bin/claude-desktop` passes
  `--password-store`, and with our flags file unstowed `main.log` reports a
  backend other than `basic_text` and the sign-in survives a restart.
- Removal: drop this row and section, `config/claude-desktop`, and
  `claude-desktop` from `STOW_PACKAGES` (`scripts/omarchy.sh`),
  `DEFAULT_PACKAGES` (`restow`), `AGENTS.md` and the
  `validate-gap` skill's app list.

## Claude accounts share limits

The agents panel (`omarchy.agents`) showed Main (`~/.claude`, Pro) and
`oscar.ruiz` (the `claude-work` home, Team) with the same Session and Weekly
limits. `omarchy-agent-usage-claude` takes a home's identity from the
`oauthAccount` in its `.claude.json`, not from its login, and names the limits
cache after it. Claude Desktop runs Claude Code with its own sign-in and the
default config, so a Code session in a Desktop signed in to work wrote the work
profile into Main's `~/.claude.json` while Main's login stayed personal; both
rows then shared `claude-limits-<work uuid>.json` and Main's plan read
"Pro 5x". Shown 2026-12-17 on 4.6.1-1 from `~/.claude/backups` (the profile
flipped 2026-12-16 at 17:39:14) and Desktop's `main.log` (a Code session on
the work org at 17:39:12–14); not reproduced live.

- Local state: none. Claude Desktop is signed in to the personal account, so
  its Code sessions write Main's own profile; work uses claude.ai in the
  browser. A wrong profile is repaired by `/login` in `claude` with the
  personal account. A second Desktop for work (`--user-data-dir` plus
  `CLAUDE_CONFIG_DIR`) runs, but its browser sign-in opens the default
  Desktop, so it was dropped (tested 2026-12-17).
- Upstream: #23527 (open) is this bug. #15981 (open) is the one-user, two-org
  collision; its fixes #16144 and #18681 (both open) key an account by
  `accountUuid` plus `organizationUuid`, both read from the same profile, so
  they don't close this.
- Closes when: the installed stable release takes a Claude home's identity
  from its login, and the two rows keep their own numbers after a Code session
  in a Desktop signed in to the other account.
- Removal: drop this row and section.

## 1Password `.env` mount jams

A 1Password Environments local `.env` is a named pipe that 1Password serves on
each read. Now and then it stops serving: every reader hangs until the
destination is turned off and on again (recreating the destination fixed one
case where toggling did not). Not reproduced on demand yet, so the trigger
here is unconfirmed. 1Password's docs say the mount "isn't designed for
concurrent access" and that watchers (Vite, IDEs) reopen it in a loop; a read
that waits on the unlock prompt also blocks.

- Check: `timeout 5 cat <path>/.env >/dev/null` exiting 124 while 1Password is
  unlocked means it is jammed; `lsof <path>/.env` names the process holding it.
  `test -p` failing means the mount is gone, not jammed.
- Workaround: run the app with `op run --environment <id> -- <cmd>` (no pipe),
  or keep `**/.env` out of watchers (VS Code `python.envFile` and
  `files.watcherExclude`, Vite `server.watch.ignored`). Nothing in this repo
  patches it.
- Upstream: 1Password has no public tracker. Reports: community thread
  "Strange Issue with environments (failure)"
  (https://www.1password.community/developers-69/strange-issue-with-environments-failure-24602),
  the VS Code hang write-up
  (https://dev.to/thechelsuk/why-a-1password-env-mount-made-vs-code-hang-2knm),
  and a third-party tool hitting the same unserved pipe
  (https://github.com/rabbilyasar/envshield/issues/104).
- Closes when: a 1Password release notes a fix for stuck local `.env` mounts
  and the check above stays `OK` through normal use (editor, dev server, lock
  and unlock).
- Removal: drop this row and section.

## herdr-app floating terminal

Wanted in the `tui` mod: `prefix+f` opens a shell in a floating window over
the layout (`openOverlay` with `kind: "window"` and a terminal block) with the
keyboard already in it, and `prefix+x` in that window ends just that shell,
leaving the space, tab and panes under it untouched. herdr-app 0.1.20 cannot
give the keyboard to a terminal in an overlay: `pane.focus {terminal}` answers
"no such pane" (it only searches layout blocks and tab panes), the window
opens without focus, and only a click focuses it. `terminal.peek` behaves the
same. Reproduced 2026-12-07; no local override is involved.

- Local state: nothing in the repo. A first version (`mods/tui/float.js`)
  was rolled back. What it taught:
  - A closed overlay cancels its unfinished tasks, so the prefix popup must
    stay open until `hc run` returns, then open the window.
  - Start the shell with `hc run --json --bg --no-parent --rm` and no
    `herdr.space`/`herdr.tab` labels, so it belongs to no tab or space.
    `terminal.peek` needs a parent (`--parent <focused terminal>`), but
    `--no-parent` is fine for a window.
  - `prefix+x` finds no pane on a window terminal (`focused().pane` is null),
    so it does nothing there. Once the window terminal has the keyboard, `x`
    should run `terminal.kill` on `focused().terminal` instead of
    `pane.close`. The window closes itself when its terminal ends.
- Upstream (`herdrdev/herdr-app`, so `gap-status.sh` needs
  `REPO=herdrdev/herdr-app`): issue 781 (open) is this gap. PR 995 (open, by
  the author of the Float Space mod) makes `pane.focus {terminal}` reach a
  floating window's terminal and gives it the keyboard back after a menu or
  palette closes. The maintainer closed PRs 388 and 877 in favour of it on
  2026-11-23. Issue 677 (open) asks for a key that opens a floating terminal
  running a command.
- Closes when: a stable herdr-app ships PR 995 or equivalent, and on this
  machine a mod can open a window terminal and focus it with `pane.focus`
  before the launching popup closes, without the popup taking the keyboard
  back.
- Then: build `prefix+f` and the `prefix+x` branch above in the `tui` mod,
  check that `x` on the floating shell leaves the space's panes alone, and
  drop this row and section.

## Adding a gap

Validate the symptom first with the `validate-gap` skill: confirm it is real,
rule out this repo's overrides, and check the Omarchy repos for an existing
issue or PR. Then add a row with its local state and the condition that closes
it.

## Closing a gap

1. Confirm the closing behaviour on this machine, not just the version.
2. Remove only what the entry names. Its "Removal" list is a starting point,
   not a limit: code, state flags, user services, CLI shims, menu rows and docs
   all count. Grep the repo for every identifier the entry introduced (command,
   flag, unit, path) and delete the leftovers the fix makes redundant; leave
   anything unrelated alone.
3. Update this table and any `README.md` / `AGENTS.md` references.
4. Re-stow the affected package (for example `restow hypr` after editing
   `input.lua`, or `restow bin` after editing `restow`).
5. Do not commit unless asked.

## Hunk ignores the Omarchy theme

Omarchy themes Hunk only through `omarchy-theme-set-hunk`, which sends running
sessions `SIGWINCH` so Hunk's `terminal` theme re-reads the terminal palette
(#13518, #15045). Two things keep that from matching the theme:

- Hunk's default has been `github-dark-default` again since modem-dev/hunk#1195
  (2026-10-16), so out of the box Hunk keeps GitHub's palette.
- Even set, `terminal` takes only the background, foreground and ANSI colours:
  panels and borders are greys mixed from those, and the accent is ANSI blue.
  In herdr the ANSI colours are libghostty's defaults too (herdrdev/herdr-app
  issue 827).

- Local patch: the `hunk` package's `config/hunk/.config/omarchy/themed/hunk.toml.tpl`
  is Hunk's whole config with an `omarchy` theme drawn from the palette;
  Omarchy renders it into `~/.local/state/omarchy/current/theme/hunk.toml`, and
  the package's `config.toml` is a link to that file. Hunk reads it at
  startup, so open sessions keep the old colours until reopened. Hunk custom
  themes can't drop their base syntax theme: GitHub's foreground shows for a
  moment before highlighting lands.
- Upstream: #22617 (issue) proposes shipping `theme = "terminal"` or a
  generated theme; the closed #10917 generated a palette the same way and was
  superseded by #13518.
- Once fixed: drop the template and the `config.toml` link, keeping the
  `hunk` package only if Hunk still needs a setting.
