# dotfiles

Personal dotfiles for the
[Omarchy](https://github.com/omacom/omarchy) `quattro` channel. The repo is
trimmed to the Omarchy-only setup — stow packages, the shell stack, and
the entrypoint all target Omarchy's stack.

## TODO: move AUR packages to OPR

These packages are still installed via `yay` in `scripts/omarchy.sh`.
The end goal is to package each one into
[`omacom/omarchy-pkgs`](https://github.com/omacom/omarchy-pkgs) so
`omarchy-pkg-add` can pick them up (the OPR is the canonical install
path on Omarchy; the script falls back to `yay` only because these
have not landed there yet).

- [x] `ngrok` — Tunneling / reverse proxy (PR open: [omacom/omarchy-pkgs#1145](https://github.com/omacom/omarchy-pkgs/pull/1145))
- [ ] `helium-browser-bin` — Browser (currently commented out in the
      script; would need a PR before this is usable).

## Quick Install

The setup is invoked directly from the omarchy-zsh package-managed shell
on an existing Omarchy install. Clone the repo, then run the script:

```bash
git clone https://github.com/MrRoiz/.dotfiles.git ~/.dotfiles
~/.dotfiles/scripts/omarchy.sh
```

The script clones the dotfiles into `~/.dotfiles` and runs
`scripts/omarchy.sh`. The script is idempotent (each step
short-circuits when its work is already done) and prints a sectioned
output (boxed headers, ruled steps, status glyphs).

If you already have the repo checked out:

```bash
bash ~/.dotfiles/scripts/omarchy.sh
```

## What `omarchy.sh` does

1. **Personal cleaner** — runs `omarchy-webapp-remove-all` (drops every
   bundled web app), then `omarchy-pkg-drop cliamp moonlight-qt`. TUI
   desktop apps and the mise stubs (claude, opencode, gh, ...) are
   kept on purpose, the opposite of the upstream
   [`omarchy-remove-preinstalls`](https://github.com/omacom/omarchy/blob/quattro/bin/omarchy-remove-preinstalls).
2. **Installs** the personal package set through omarchy commands:
   - `omarchy-pkg-add` for repo + OPR packages
   - `omarchy-install-dev-env node` plus `mise use --global` for `uv`,
     terraform and terragrunt — Omarchy preinstalls mise (`mise-bin`) and
     puts its shims on `PATH`, so node, uv, terraform and terragrunt are
     all mise-managed instead of Arch/AUR packages (no nvm). Python itself
     is not installed globally; uv downloads the interpreter a project
     needs.
   - `omarchy-install-browser zen` / `omarchy-install-terminal kitty` /
     `omarchy-install-dev-env rust` for the apps with dedicated installers
     (Steam, Spotify and Zed are **not** installed here — the Omarchy
     launcher pulls them in on first open via `omarchy-install-and-launch`)
   - `omarchy-zsh` (+ `omarchy-setup-zsh`) for the shell — installs the
     omarchy-zsh template, makes bash exec zsh, and brings Omarchy's
     starship-based shell config. omarchy-zsh's `zoptions` already
     covers history-search (up/down arrow), zsh-syntax-highlighting and
     fzf file/git/variable widgets, and its `shell/all` ships the
     omadots aliases (ls/cd/git/d/t/n/open). The git aliases in
     `zsh/aliases/git.sh` fill the gap left by dropping omz's `git`
     plugin; oh-my-zsh and p10k are intentionally not used.
   - `yay` for AUR-only packages (`ngrok`,
     with `helium-browser-bin` commented out as a TODO to PR into OPR)
3. **Configures**:
   - Stows only the packages whose apps are installed on Omarchy
     (`kitty`, `herdr-app`, `herdr-core`, `opencode`, `mega`, `starship`,
     `hunk`, `chromium-theme`)
     and removes `~/.config/<pkg>` for them (except `herdr-app`, whose folder
     the app keeps its own state in) and for the dropped apps
     (`hyprland`, `swaync`, `vicinae`, `waybar`, `wlogout`, `satty`,
     `sherlock`) so `stow` does not conflict. The `wireplumber` package is
     stowed separately for the headset-mic helper (see
     [Headset microphone](#headset-microphone)) so Omarchy's own
     WirePlumber configs are preserved. The `alsa-card-profile` package is
     stowed separately for the combined analog + HDMI profile (see
     [HDMI audio](#hdmi-audio)).
   - Runs `omarchy-theme-refresh`, so Omarchy writes its theme into the
     Herdr app's folder that Stow just created.
   - Loads the `chromium-theme` package's extension in Chromium and
     blanks the color Omarchy sets by policy, which would win over it.
   - Sets `omarchy-default-browser zen` and `omarchy-default-terminal
     kitty` (the same commands the Omarchy launcher's defaults menu uses),
     `omarchy-icons-set Original` so apps keep their own icons instead
     of the theme-coloured Papercraft set, and `omarchy-dock visibility
     off` to turn the dock off.
   - `omarchy bar set omarchy.clock format "MMM dd hh:mmAP"` — matches
     the clock text format the dotfiles used to print under waybar
     (`{0:%b %d} {0:%I:%M%p}`).
   - 1Password trusts `zen-bin` (the Zen browser process name).
   - rnvim drops `omarchy-nvim` (the prebuilt LazyVim config Omarchy
     ships) and replaces `~/.config/nvim` with the user's rnvim setup.

## Headset microphone

The 3.5 mm combo jack is a single socket for both headphones and a headset
microphone. The sound card actually exposes **two microphones behind that one
socket**: the internal mic and the headset's mic. Linux sees them as
two *ports* — think "input choices" — of the same microphone device.

Omarchy's audio panel lists microphone **devices**, not ports, so the headset
mic has no row to click. It also falls back to the internal mic after the
headset is unplugged and plugged back in.

A WirePlumber rule (`api.acp.auto-port`) was tried first, but it did not
restore the headset port after a replug on the ALC256 codec.

So the repo installs a tiny user service, `omarchy-headset-mic`, which watches
the headphone jack and selects the matching input:

| Jack state | Microphone used |
| --- | --- |
| headset plugged in | headset mic (`analog-input-headset-mic`) |
| headset unplugged | internal mic (`analog-input-internal-mic`) |

It is installed even if the headset is unplugged during setup: the headset
mic may only appear when something is plugged in, and the service waits for
it. On machines without that port or jack control it does nothing, and it
never touches output, Bluetooth, or other audio devices.

It runs as a per-user service. To turn it off:

```bash
systemctl --user disable --now omarchy-headset-mic.service
```

The service does **not** set input volume. On the ALC256 codec 100% adds +30 dB
of capture gain plus +30 dB of analog boost and clips; lower the input once in
the Omarchy audio panel. Around 40% is the highest level without the analog
boost, and WirePlumber remembers it per port.

## HDMI audio

The sound card offers analog and HDMI as two **mutually exclusive** profiles:
one active profile, one set of outputs. Omarchy's audio panel lists playback
devices, not profiles, so with the analog profile active an attached display
has no HDMI output to click — the TV is detected by ALSA and still has no sink.

Switching profiles by hand made the other output disappear, so the repo
instead adds one **combined** profile. The `alsa-card-profile` package ships a
user-level copy of the card's profile set that re-includes the packaged one and
appends a profile carrying both output mappings:

```ini
[Profile output:analog-stereo+output:hdmi-stereo+input:analog-stereo]
description = Analog Stereo + HDMI Stereo
output-mappings = analog-stereo hdmi-stereo
input-mappings = analog-stereo
priority = 7000
```

Both outputs then exist at the same time and the normal audio panel lists both
(the display appears under its name, e.g. "SAMSUNG"), so you just pick one. No
helper, no keybinding and no switching profiles by hand.

`omarchy.sh` stows the profile set, restarts WirePlumber (ACP only reads the set
when the card is created) and selects the combined profile once; WirePlumber
then remembers it. On a machine whose card does not offer that profile, it
leaves the card's profile as it is. After editing the profile set, run
`systemctl --user restart wireplumber`; `restow` does not restart it.

To turn it off:

```bash
cd ~/.dotfiles/config && stow --delete -t "$HOME" alsa-card-profile
systemctl --user restart wireplumber
```

## Window focus with HJKL

`SUPER + H/J/K/L` focuses windows and `SUPER + SHIFT + H/J/K/L` swaps them.
The three Omarchy defaults that used J/K/L moved:

| Old | New |
| --- | --- |
| `Super + J` toggle split | `Super + Alt + J` |
| `Super + K` keybindings | `Super + Ctrl + Shift + K` |
| `Super + L` workspace layout | `Super + Alt + L` |

`bindings.lua` in the `hypr` package unbinds the original `SUPER + J/K/L`,
rebinds the displaced actions above, then adds the HJKL keys. No Fn layer
needed.

## Layout

- `scripts/omarchy.sh` — the only installer; self-contained
  (does not source other scripts/setup files).
- `KNOWN-GAPS.md` — gaps against Omarchy and other upstreams, their local state, and what
  removes each; validate new ones with the `validate-gap` skill and re-check
  them with `gap-watch`.
- `config/bin/.local/bin/restow` — restow every managed package from
  `~/.dotfiles` (main packages + `hypr` + `wireplumber` + `alsa-card-profile` +
  `starship`).
  `omarchy-toggle-monitor-workspaces` switches Omarchy's per-monitor
  workspaces to global numbering (see `KNOWN-GAPS.md`).
- `config/hypr/.config/hypr/{looknfeel,input,bindings,monitors}.lua` —
  personal Hyprland overrides. The `hypr` package is stowed file-by-file so
  the rest of Omarchy's Hyprland config stays managed by Omarchy. It also
  ships `config/hypr/.config/default/hypr/monitor-workspaces.lua`, the
  per-monitor workspace toggle port (see `KNOWN-GAPS.md`), and `xdph.conf`,
  which embeds the cursor in screen shares (see `KNOWN-GAPS.md`).
- `config/<app>/.config/<app>/…` — Stow packages. Only the ones whose
  apps are installed on Omarchy are stowed (see `STOW_PACKAGES` in
  `omarchy.sh`). The `mega` package ships the user systemd unit that
  `omarchy.sh` enables after stow; the `starship` package ships the prompt
  config as the single file `~/.config/starship.toml`; the `alsa-card-profile`
  package ships `~/.config/alsa-card-profile/mixer/profile-sets/default.conf`,
  which adds the combined analog + HDMI profile (see
  [HDMI audio](#hdmi-audio)).
- `zsh/aliases/{git,docker,tools}.sh`, `zsh/functions.sh`, `zsh/setup.sh` —
  sourced by `omarchy.sh` after the omarchy-zsh template. The git aliases in
  `aliases/git.sh` fill the gap left by dropping omz's `git` plugin.

## Notes

- The Herdr app (`herdr-app`, with `herdr-core`) comes from the Omarchy
  package repo, so `pacman -Syu` and `omarchy update` upgrade it. It replaces
  the herdr TUI, which `omarchy.sh` leaves installed for you to remove.
- MEGAcmd comes from MEGA's own pacman repo (`[DEB_Arch_Extra]`,
  `https://mega.nz/linux/repo/Arch_Extra/$arch`, configured in
  `/etc/pacman.conf`), so `pacman -Syu` and `omarchy update` upgrade it like
  any repo package. `scripts/omarchy.sh` only downloads the tarball and runs
  `pacman -U`, which adds no repo: on a machine without that entry the package
  stays foreign (`pacman -Qm`) and never updates.
- Tailscale is installed through `omarchy-pkg-add`; the script enables
  `tailscaled.service`, makes your user the Tailscale operator (so `tailscale`
  needs no sudo), prints `tailscale up` — it never runs it, because that waits on
  a browser login — and enables the bar widget with
  `omarchy-plugin-enable omarchy.tailscale`. Omarchy's own
  `omarchy-install-service-tailscale` additionally adds Taildrop and the admin
  web app — run it if you want those.
- Monitor layout: laptop `eDP-1` on the left (`0x0`) and HDMI `HDMI-A-1` on
  the right (`1920x-300`). The HDMI sits higher; adjust the `-300` offset in
  `config/hypr/.config/hypr/monitors.lua`.
- Node, uv and terraform/terragrunt are mise-managed. The global versions
  live in `~/.config/mise/config.toml` (written by `mise use --global`) and
  per-project versions come from a project `mise.toml`/`.tool-versions`; nvm
  is not installed and `zsh/setup.sh` has no version-manager hook. Node also
  reads `.nvmrc`/`.node-version` (idiomatic version files are enabled for
  `node`), installing a missing version on first use. Python is not installed
  globally: `uv run` / `uv python install` fetch the interpreter a project
  pins, and uv reads the project's `.python-version` itself.
- p10k and oh-my-zsh are not used. The prompt is `omarchy-zsh`'s
  starship; history-search, syntax-highlighting and the omadots
  aliases come from the omarchy-zsh package; nothing extra is layered on top.
- On Omarchy the login shell stays bash and zsh launches through the
  bash exec-zsh drop-in that `omarchy-setup-zsh` writes. Do not `chsh`
  to zsh — see
  [discussion #2495](https://github.com/omacom/omarchy/discussions/2495).
- The non-omarchy installer's `scripts/setup/{setup,system,packages,
  dotfiles,utils}.sh` and the unused stow packages / config-templates
  are not part of this repo.
