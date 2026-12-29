#!/usr/bin/env bash

# =============================================================================
# Omarchy Setup Script
# =============================================================================
# Runs on top of an Omarchy installation:
#   1. Updates Omarchy so its checkout and package repos are current.
#   2. Removes preinstalled Omarchy apps we don't use (personal cleaner).
#   3. Installs the personal package set, always through omarchy commands,
#      plus Tailscale.
#   4. Asks for a work email used by Git repos under ~/Work, then ports
#      dotfiles (stow), Hyprland overrides, zsh, defaults, and the status bar
#      clock.
#   5. Installs the wired headset microphone helper.
#   6. Installs the combined analog + HDMI audio profile.
#   7. Clones the Omarchy plugins I own into ~/Projects and links them into
#      the Omarchy shell.
#
# Usage:
#   Direct:  bash ~/.dotfiles/scripts/omarchy.sh
#
# Omarchy commands used:
#   - omarchy-update                  update Omarchy and system packages
#   - omarchy-pkg-add <pkgs...>      non-interactive install (Arch repos +
#                                    the Omarchy package repo)
#   - omarchy-pkg-drop <pkgs...>     non-interactive remove
#   - omarchy-webapp-remove-all      removes every Chromium web app
#
# The login shell intentionally stays bash: the SDDM -> wayland-session ->
# /etc/profile.d boot chain expects it
# (https://github.com/omacom/omarchy/discussions/2495). Zsh comes through the
# official omarchy-zsh package: omarchy-setup-zsh makes ~/.bashrc exec zsh and
# loads Omarchy's shell config (starship prompt replaces p10k), with the
# dotfiles aliases/functions appended after that template. zsh launches
# through the bash exec-zsh drop-in that omarchy-setup-zsh writes.
# =============================================================================

set -e

# Constants
DOTFILES_REPO="https://github.com/MrRoiz/.dotfiles.git"
DOTFILES_DIR="${DOTFILES_DIR:-$HOME/.dotfiles}"
SCRIPT_DIR="$DOTFILES_DIR/scripts"
# Job and client code lives here; repos under it commit with the work email.
WORK_DIR="$HOME/Work"
# Untracked: the work email is machine-specific, so it never enters the repo.
WORK_GITCONFIG="$HOME/.config/git/work"
# Plugins I own are developed in their own checkouts here and loaded by the
# Omarchy shell through symlinks, so edits apply on a shell restart
# (omarchy-restart-shell).
PROJECTS_DIR="$HOME/Projects"
OMARCHY_PLUGINS_DIR="$HOME/.config/omarchy/plugins"

# Omarchy bar-widget plugins I own (author and maintain), as opposed to ones
# installed from the marketplace with `omarchy plugin add`. One
# "<plugin id> <git URL>" per entry; each is cloned into ~/Projects/<repo name>.
OWNED_PLUGINS=(
  "roiz.omacabin https://github.com/MrRoiz/omacabin.git"  # Docker in the bar
)

# The agent harnesses set up here, by their skills CLI ids
# (`npx skills add --help`). A harness added here gets every AGENT_SKILLS
# entry on the next install.
AGENT_HARNESSES=(claude-code opencode)

# The skills CLI release to run. Pinned, like the skills below, so that a
# compromised release can't reach this machine through a re-run.
SKILLS_CLI_VERSION=1.10.1

# Agent skills that live in other repos, installed in every AGENT_HARNESSES
# harness with the skills CLI on each run. One
# "<skill name> <GitHub owner/repo> <full commit SHA>" per entry: read the
# skill at that commit before adding or bumping it. Skills of our own go in
# agent/skills instead.
AGENT_SKILLS=()

# Stow packages applied on Omarchy. The rest of config/ (hyprland, swaync,
# vicinae, waybar, wlogout, satty, sherlock) is dropped because those apps
# are no longer installed here — Omarchy's own stack replaces them or they
# were never omarchy-relevant.
STOW_PACKAGES=(kitty herdr-app herdr-core opencode mega bin starship spotify claude-desktop omarchy-themes omarchy-menu claude agents hunk chromium-theme)

# =============================================================================
# Local Helpers
# =============================================================================
# The Omarchy setup is self-contained: it does not source the other scripts
# in scripts/setup/ (those are the non-omarchy installer's helpers and pull
# in functions irrelevant here, like stow_dotfiles / setup_sddm). The few
# helpers the flow still needs are inlined below.

# Whether a package ships the whole ~/.config/<pkg> folder, which is then one
# link into the repo. herdr-app ships only some files of its folder: the app
# keeps its own state there.
is_whole_folder_package() {
  local pkg=$1
  [[ $pkg != herdr-app && -d $DOTFILES_DIR/config/$pkg/.config/$pkg ]]
}

# rnvim: drop Omarchy's prebuilt LazyVim config (omarchy-nvim) and replace it
# with the user's rnvim setup. omarchy-nvim ships ~/.config/nvim as part of
# its PKGBUILD, so removing the package also removes the dir; we defensively
# wipe it before cloning rnvim in case the package has already been
# removed but the dir is still there.
install_rnvim() {
  print_header "INSTALLING PACKAGES - RNVIM CONFIGURATION"

  print_substep "Removing omarchy-nvim (LazyVim prebuilt config)..."
  omarchy-pkg-drop omarchy-nvim

  rm -rf "$HOME/.config/nvim"

  if [ -d "$HOME/.config/nvim" ]; then
    print_substep "rnvim already installed, pulling latest changes..."
    git -C "$HOME/.config/nvim" pull
  else
    git clone https://github.com/MrRoiz/rnvim.git "$HOME/.config/nvim"
    print_substep "rnvim installed!"
  fi
}

# Mega: same flow as the non-omarchy installer — guided, asks before
# anything destructive. The systemd unit ships as a user service in the
# `mega` stow package (config/mega/.config/systemd/user/mega-cmd.service)
# and is enabled with `systemctl --user` after stow runs.
install_and_setup_mega() {
  print_header "INSTALLING PACKAGES - MEGA"

  if command -v mega-cmd &>/dev/null; then
    print_substep "Mega cmd is already installed"
    return
  fi

  read -p "Do you want to install and setup Mega? [y/N] " -n 1 -r
  echo
  [[ ! $REPLY =~ ^[Yy]$ ]] && return

  wget https://mega.nz/linux/repo/Arch_Extra/x86_64/megacmd-x86_64.pkg.tar.zst -P /tmp && \
    sudo pacman -U "/tmp/megacmd-x86_64.pkg.tar.zst"

  MEGA_SYNC_FOLDER="$HOME/Mega"
  mkdir -p $MEGA_SYNC_FOLDER

  echo ""
  read -p "Enter your Mega email: " -r mega_email
  read -s -p "Enter your Mega password: " -r mega_password
  echo ""

  mega-login "$mega_email" --password "$mega_password"
  mega-sync $MEGA_SYNC_FOLDER /

  # The unit is enabled in the configuration phase (after stow has linked
  # ~/.config/systemd/user/mega-cmd.service into place). The install above
  # has populated ~/.config/Mega; the daemon picks that up on next start.
  print_substep "Mega configured (systemd enable runs after stow)"
}

# Tailscale: the package plus the daemon, with this user as the operator so
# tailscale commands need no sudo. Joining the tailnet is left to the user,
# because `tailscale up` waits on a browser login; the script prints it instead
# of running it.
install_and_setup_tailscale() {
  print_header "INSTALLING PACKAGES - TAILSCALE"

  if command -v tailscale &>/dev/null; then
    print_substep "Tailscale is already installed"
  else
    omarchy_pkg_add "tailscale"
  fi

  # tailscaled owns the TUN device, DNS and routes; the tailscale CLI only talks
  # to it over /var/run/tailscale/tailscaled.sock, so the daemon must run before
  # `tailscale up` can do anything. It is a privileged system unit: enable starts
  # it at boot, --now for this session.
  sudo systemctl enable --now tailscaled.service
  if ! sudo tailscale set --operator="$USER"; then
    print_substep "Run 'sudo tailscale set --operator=$USER' to manage Tailscale without sudo"
  fi
  print_substep "Join the tailnet with 'tailscale up'"

  # Adds the Tailscale widget (status + send/receive) to the Omarchy bar.
  omarchy-plugin-enable omarchy.tailscale
}

# Owned plugins: clone each into ~/Projects (a working checkout, left as it
# is when present), link it into the shell's plugin folder and put it on the
# bar. putBarWidget enables a widget only where it isn't on the bar yet, so a
# re-run leaves one the user moved alone; each manifest picks its section.
# Needs the shell running, as the Tailscale widget does.
install_owned_plugins() {
  print_header "INSTALLING OWNED PLUGINS"

  mkdir -p "$PROJECTS_DIR" "$OMARCHY_PLUGINS_DIR"
  local entry id repo checkout
  for entry in "${OWNED_PLUGINS[@]}"; do
    read -r id repo <<< "$entry"
    checkout="$PROJECTS_DIR/$(basename "$repo" .git)"

    if [ -d "$checkout/.git" ]; then
      print_substep "$id already cloned at $checkout"
    else
      git clone "$repo" "$checkout"
    fi
    ln -sfn "$checkout" "$OMARCHY_PLUGINS_DIR/$id"
    print_ok "Linked $OMARCHY_PLUGINS_DIR/$id -> $checkout"
  done

  omarchy-shell shell rescanPlugins >/dev/null
  local result
  for entry in "${OWNED_PLUGINS[@]}"; do
    read -r id repo <<< "$entry"
    result=$(omarchy-shell shell putBarWidget "$id" '{}')
    if [[ $result != "ok" ]]; then
      print_fail "Couldn't put $id on the bar: $result"
      return 1
    fi
    print_ok "$id is on the bar"
  done
}

# Clone the dotfiles repo at $DOTFILES_DIR if it isn't there already.
check_or_clone_dotfiles() {
  print_step "Checking/Cloning dotfiles repository"
  if [ -d "$DOTFILES_DIR" ]; then
    print_substep "dotfiles repo already exists"
  else
    print_substep "Cloning dotfiles repository..."
    git clone "$DOTFILES_REPO" "$DOTFILES_DIR"
  fi
}

# Work Git identity: repos under $WORK_DIR commit with a work email; everything
# else keeps the personal identity Omarchy's install/user/git.sh set. The
# global config includes $WORK_GITCONFIG only for repos under $WORK_DIR.
setup_work_git_identity() {
  print_step "Setting up the work Git identity"
  local current_email
  current_email=$(git config --file "$WORK_GITCONFIG" user.email 2>/dev/null || true)
  if [[ -n $current_email ]]; then
    print_substep "Work email already set: $current_email (edit $WORK_GITCONFIG to change it)"
    return
  fi

  local work_email
  read -p "Work email for repos under ~/Work (leave empty to skip): " -r work_email
  if [[ -z $work_email ]]; then
    print_warn "Skipped: repos under ~/Work keep your personal email"
    return
  fi
  if [[ $work_email != *@*.* ]]; then
    print_warn "'$work_email' doesn't look like an email; skipped (re-run to set it)"
    return
  fi

  mkdir -p "$WORK_DIR"
  git config --file "$WORK_GITCONFIG" user.email "$work_email"
  # Appended after Omarchy's [user] block, so the work email wins under ~/Work.
  git config --global "includeIf.gitdir:$WORK_DIR/.path" "$WORK_GITCONFIG"
  print_ok "Repos under ~/Work commit as $work_email"
}

# =============================================================================
# Terminal Style
# =============================================================================
# Plain-text sectioned output: big boxed headers, ruled steps, indented
# substeps, ✓ / ✗ / ! status glyphs. No colors: the user will pick a palette
# later, and palette references in the install path only get in the way of
# that choice. The glyphs (◆ ▸ · ✓ ✗ !) survive the removal — they're text,
# not color.

G_DIA='◆'; G_STEP='▸'; G_SUB='·'; G_OK='✓'; G_FAIL='✗'; G_WARN='!'

H_BAR='════════════════════════════════════════════════════════════════════════════════'
S_BAR='──────────────────────────────────────────────────────────────────────────────────'

print_header() {
  local title="$1"
  printf '\n'
  printf '╔%s╗\n'  "$H_BAR"
  printf '║  %s %s\n' "$G_DIA" "$title"
  printf '╚%s╝\n'  "$H_BAR"
  printf '\n'
}

print_step() {
  printf '\n'
  printf '%s\n' "$S_BAR"
  printf '%s  %s\n' "$G_STEP" "$1"
  printf '%s\n' "$S_BAR"
}

print_substep() {
  printf '    →  %s\n' "$1"
}

print_ok()    { printf '    %s   %s\n' "$G_OK"   "$1"; }
print_warn()  { printf '    %s   %s\n' "$G_WARN" "$1"; }
print_fail()  { printf '    %s   %s\n' "$G_FAIL" "$1"; }

print_done() {
  local title="$1"
  printf '\n'
  printf '╔%s╗\n'  "$H_BAR"
  printf '║  %s %s\n' "$G_OK" "$title"
  printf '╚%s╝\n'  "$H_BAR"
  printf '\n'
}

show_banner() {
  printf '\n'
  printf '   ┌──────────────────────────────────────────────────────────┐\n'
  printf '   │                                                          │\n'
  printf '   │  %s OMARCHY  personal setup                            │\n' "$G_DIA"
  printf '   │  cleaner · omarchy install commands · stow               │\n'
  printf '   │                                                          │\n'
  printf '   └──────────────────────────────────────────────────────────┘\n'
  printf '\n'
}

# =============================================================================
# Omarchy Preinstalls Cleaner
# =============================================================================
# Personal cleaner, based on upstream bin/omarchy-remove-preinstalls with
# two tweaks: TUI desktop apps are KEPT (upstream also runs
# omarchy-tui-remove-all) and the mise stubs are KEPT (claude, opencode,
# gh, ...). Both happen by simply not running the corresponding upstream
# commands — the result is fewer packages removed than upstream drops.
# =============================================================================

clean_omarchy_preinstalls() {
  print_header "REMOVING OMARCHY PREINSTALLS"

  if ! gum confirm --affirmative "Yes" --negative "No" "Remove preinstalled Omarchy apps (all web apps + unused packages)?"; then
    print_warn "Skipping preinstall cleanup"
    return
  fi

  print_substep "Removing all web apps..."
  omarchy-webapp-remove-all

  # Mark preinstalls as handled so Omarchy does not re-provision them.
  mkdir -p ~/.local/state/omarchy
  touch ~/.local/state/omarchy/preinstalls-removed

  # Only the explicitly unwanted ones: cliamp and moonlight-qt. Everything
  # else upstream drops (aether, pinta, obsidian, omacut, monologue, omacalc,
  # omawrite, hype, signed, ...) stays.
  print_substep "Dropping unused preinstalled packages..."
  omarchy-pkg-drop cliamp moonlight-qt
  print_ok "Removed cliamp and moonlight-qt"
}

# =============================================================================
# Omarchy Package Installation
# =============================================================================
# Everything not already preinstalled by Omarchy's base set. Skipped on
# purpose (omarchy-base.packages already provides them): docker,
# docker-compose, docker-buildx, tmux, fzf, jq, eza, btop,
# ripgrep, imagemagick, nvim, unzip, man-db, gnome-keyring, wl-clipboard,
# sddm, yay, mise, localsend, noto-fonts (+cjk/+emoji),
# brightnessctl, bluez, starship, zoxide, nautilus.
#
# Also NOT installed here because the Omarchy stack replaces them:
#   - vicinae-bin (Omarchy's own quickshell launcher)
#   - swaync      (Omarchy handles notifications itself)
#   - swayosd     (omarchy-osd)
#   - better-control-git (omarchy-bluetooth-device / omarchy-network-*)
#   - satty      (omarchy-capture-* -> the preinstalled omasnap app)
#   - seahorse   (gnome-keyring is preinstalled; 1Password covers secrets)
# =============================================================================

omarchy_pkg_add() {
  print_step "Installing via omarchy-pkg-add: $1"
  omarchy-pkg-add $1
}

install_omarchy_packages() {
  print_header "INSTALLING PACKAGES - OMARCHY"

  # Compositor / Hyprland essentials
  # Omarchy already provides the hyprland stack (hyprpaper/hyprlock/hypridle,
  # qt6-wayland), its own polkit agent, and the screenshot flow
  # (omarchy-capture-* -> omasnap; grim/slurp are preinstalled, no satty
  # needed). gnome-keyring is preinstalled; 1Password covers secrets, so the
  # seahorse GUI is skipped too.

  # Multimedia (mpv ships in omarchy-base.packages, so no vlc; imv is the
  # preinstalled image viewer; omarchy records through gpu-screen-recorder)
  omarchy_pkg_add "obs-studio"

  # Fonts — omarchy ships ttf-jetbrains-mono-nerd-basic (smaller icon set);
  # the full Nerd Font adds the rest of the Material Design / FA / etc.
  # glyphs the basic variant strips. kitty config uses "JetBrainsMono NF".
  omarchy_pkg_add "ttf-jetbrains-mono-nerd"

  # Steam, Spotify and Zed are not pre-installed here. The Omarchy launcher
  # installs them lazily on first open via omarchy-install-and-launch (which
  # runs the install halves — lib32 GPU drivers for Steam, the package, and
  # the omarchy-lifecycle-dispatch post-install hook — then launches the
  # app). Pre-installing them in setup would do the same work twice.

  # Terminal
  # kitty is installed through omarchy-install-terminal in the configuration
  # phase, after stow, so it becomes the default terminal without Omarchy
  # copying its default kitty config over the stowed one.

  # Utilities
  # 1password (+1password-cli) and its Chromium extension are installed by
  # omarchy-install-service-1password, which omarchy-launch-1password runs
  # automatically on first launch.
  omarchy_pkg_add "typora"             # Omarchy package repo
  omarchy_pkg_add "slack-desktop"      # Omarchy package repo
  omarchy_pkg_add "veracrypt"

  # Devtools
  # proton-vpn-gtk-app straight from the Arch repos. lazydocker and lazygit
  # stay on Omarchy's packages (both ship in omarchy-base.packages). The
  # language toolchains — node, uv, terraform, terragrunt — and
  # aws-cli, gh, just, sops are mise-managed instead; see
  # install_mise_toolchains.
  omarchy_pkg_add "lazydocker lazygit"
  # The Herdr desktop app (herdr-core comes with it, from the Omarchy package
  # repo) replaces the herdr TUI that omarchy-base.packages preinstalls. The
  # TUI is left installed: removing it is up to you.
  omarchy_pkg_add "herdr-app"
  # Hunk, the diff viewer Omarchy's dev layouts open, the way Install > CLI
  # installs it. A mise copy left over from before Omarchy packaged it would
  # shadow the package through its shim.
  print_step "Installing via omarchy-pkg-add-curated: hunk"
  omarchy-pkg-add-curated hunk
  if [[ -n $(mise ls --installed hunk 2>/dev/null) ]]; then
    mise uninstall --all hunk
  fi
  omarchy_pkg_add "dbeaver packer yaak"
  omarchy_pkg_add "proton-vpn-gtk-app"
  omarchy_pkg_add "wget bind stow"

  # Apps installed through their dedicated Omarchy app installer. Zen
  # stays because it doesn't auto-launch.
  print_step "Installing via omarchy-install-browser: zen"
  omarchy-install-browser zen         # installs zen-browser-bin + chromium policies
  print_step "Installing via omarchy-install-dev-env: rust"
  omarchy-install-dev-env rust        # rustup toolchain
}

# =============================================================================
# Mise Toolchains
# =============================================================================
# mise is preinstalled on Omarchy (omarchy-base.packages: mise-bin) and its
# shims dir is on PATH from the Omarchy shell bootstrap, so zsh picks the
# tools up without nvm or an activation line in the dotfiles.
#
# node goes through Omarchy's own dev-env installer (a thin wrapper over
# `mise use --global`). Python is not installed globally: uv, declared through
# mise with the rest below, downloads the interpreter each project asks for.
# aws-cli, gh, just, sops, terraform and terragrunt have no dev-env recipe, so
# they are declared through mise directly.
# aws-cli-v2's, github-cli's, just's and sops's Omarchy packages are dropped
# first so the tools track upstream releases instead of the lagging repo
# packages. lazydocker, lazygit and the Herdr app are not handled here: they
# come from Omarchy's packages (see install_omarchy_packages).
# =============================================================================

install_mise_toolchains() {
  print_header "INSTALLING TOOLCHAINS (MISE)"

  print_step "Installing via omarchy-install-dev-env: node"
  omarchy-install-dev-env node

  # nvm-style version files: mise only reads .nvmrc / .node-version for the
  # tools enabled in the global config. The global version stays the default; a
  # project file overrides it and the version installs on first use
  # (auto_install defaults to true). Python is uv's business, and uv reads a
  # project's .python-version itself.
  if ! mise settings get idiomatic_version_file_enable_tools 2>/dev/null | grep -qw node; then
    mise settings add idiomatic_version_file_enable_tools node
  fi

  print_step "Installing via mise: aws-cli gh just sops terraform terragrunt uv"
  if omarchy-pkg-present aws-cli-v2; then
    omarchy-pkg-drop aws-cli-v2
  fi
  if omarchy-pkg-present github-cli; then
    omarchy-pkg-drop github-cli
  fi
  if omarchy-pkg-present just; then
    omarchy-pkg-drop just
  fi
  if omarchy-pkg-present sops; then
    omarchy-pkg-drop sops
  fi
  mise use --global aws-cli@latest gh@latest just@latest sops@latest terraform@latest terragrunt@latest uv@latest

  # Claude Code ships several releases a day; wait 1h instead of mise's 24h
  # default before picking one up. The version is set first because a tool
  # entry needs one before it takes options.
  print_step "Holding back Claude Code releases for 1h (mise default: 24h)"
  mise config set --global tools.claude.version latest
  mise config set --global tools.claude.minimum_release_age 1h
}

setup_omarchy_docker() {
  print_header "SETTING UP DOCKER (OMARCHY)"

  # docker / docker-compose / docker-buildx ship in omarchy-base.packages.
  print_substep "Enabling docker service..."
  sudo systemctl enable --now docker

  # Omarchy's sudoless-docker setup (asks y/N via gum).
  omarchy-setup-security-sudoless-docker
}

# =============================================================================
# Zsh
# =============================================================================
# Zsh switches through the official omarchy-zsh package. omarchy-setup-zsh
# backs up the rc files, installs Omarchy's template ~/.zshrc (zoptions +
# shared shell config loading the starship prompt) and appends the bash
# exec-zsh drop-in, so the login shell stays bash. The dotfiles' own
# aliases/functions are appended after the template via zsh/setup.sh. omz
# is intentionally NOT installed: its features overlap with omarchy-zsh's zoptions
# (history search, syntax highlighting, fzf widgets, omadots aliases) and
# the missing pieces are kept minimal in the dotfiles' own aliases.
# =============================================================================

setup_omarchy_zsh() {
  print_header "SETTING UP ZSH"

  omarchy_pkg_add "omarchy-zsh zsh-autosuggestions"
  omarchy-setup-zsh

  local zshrc="$HOME/.zshrc"
  if ! grep -q "dotfiles/zsh/setup.sh" "$zshrc"; then
    cat >> "$zshrc" <<'EOF'

# Dotfiles zsh: aliases, functions.
source "$HOME/.dotfiles/zsh/setup.sh"
EOF
  fi
}

# =============================================================================
# Status Bar Clock
# =============================================================================
# Omarchy quattro ships its own bar (no waybar); the clock format is set
# with `omarchy-bar set`. Matches the dotfiles waybar clock text
# `{0:%b %d} {0:%I:%M%p}` -> "Oct 15 10:30PM".
#
# NOTE: right-clicking the clock cycles the built-in formats and writes the
# choice back to shell.json, which would replace this custom format.
# =============================================================================

setup_omarchy_bar_clock() {
  print_header "SETTING UP BAR CLOCK"

  # Qt format: MMM=abbrev month, dd=padded day, hh=12h padded, AP=AM/PM
  omarchy-bar set omarchy.clock format "MMM dd hh:mmAP"
}

setup_omarchy_1password_browsers() {
  print_header "TRUSTING BROWSERS IN 1PASSWORD"

  # 1Password matches the browser executable/process name. Zen's browser
  # process runs as zen-bin; trust only that name.
  sudo mkdir -p /etc/1password
  sudo touch /etc/1password/custom_allowed_browsers
  printf 'zen-bin\n' | sudo tee /etc/1password/custom_allowed_browsers >/dev/null
  sudo chown root:root /etc/1password/custom_allowed_browsers
  sudo chmod 755 /etc/1password/custom_allowed_browsers
}

# Set zen as the default browser, kitty as the default terminal, the apps' own
# icons (not the theme-coloured Papercraft set) and no dock via the same
# commands the Omarchy launcher uses. Idempotent (each just writes the value every time; no
# launches).
setup_omarchy_defaults() {
  print_header "SETTING OMARCHY DEFAULTS"

  omarchy-default-browser zen
  omarchy-default-terminal kitty
  omarchy-icons-set Original
  omarchy-dock visibility off
}

# Stow only the packages whose apps are still installed/configured on Omarchy,
# and wipe their ~/.config entries first so stow does not refuse on the files
# Omarchy ships there by default.
stow_personal_dotfiles() {
  print_step "Stowing personal dotfiles"

  # Only a package that ships the whole folder owns it. One that ships single
  # files must not delete a same-named folder the app uses: the spotify
  # package ships spotify-flags.conf, and ~/.config/spotify holds the login.
  for pkg in "${STOW_PACKAGES[@]}"; do
    if is_whole_folder_package "$pkg"; then
      rm -rf "$HOME/.config/$pkg"
    fi
  done
  # Drop .config dirs whose apps are not installed on Omarchy.
  for pkg in hyprland swaync vicinae waybar wlogout satty sherlock; do
    rm -rf "$HOME/.config/$pkg"
  done
  # starship is a single file, not a ~/.config/<pkg> dir, so the loop above
  # misses Omarchy's default starship.toml.
  rm -f "$HOME/.config/starship.toml"
  # Drop the old Omarchy XCompose overrides; compose sequences are not used here.
  rm -f "$HOME/.XCompose"

  # The omarchy-themes, omarchy-menu, hunk and chromium-theme packages live under
  # ~/.config/omarchy, which Omarchy owns and populates. Ensure the parents are
  # real directories, or Stow folds them into symlinks pointing at the repo and
  # Omarchy then writes its configs in here.
  mkdir -p "$HOME/.config/omarchy/themes" "$HOME/.config/omarchy/extensions" "$HOME/.config/omarchy/themed"
  # The checkout is canonical for the menu extension. Back up a plain user file
  # before Stow replaces it with a symlink.
  if [[ -f "$HOME/.config/omarchy/extensions/omarchy-menu.jsonc" \
    && ! -L "$HOME/.config/omarchy/extensions/omarchy-menu.jsonc" ]]; then
    mv "$HOME/.config/omarchy/extensions/omarchy-menu.jsonc" \
      "$HOME/.config/omarchy/extensions/omarchy-menu.jsonc.bak.$(date +%s)"
  fi

  # The claude package links the shared skills through ~/.claude/skills, and
  # the agents package links ~/.agents/AGENTS.md beside Omarchy's shared
  # skills. Keep those parents real, or Stow folds them into symlinks and the
  # apps write their own files into the repo.
  mkdir -p "$HOME/.claude/skills" "$HOME/.agents"
  if [[ -f "$HOME/.agents/AGENTS.md" && ! -L "$HOME/.agents/AGENTS.md" ]]; then
    mv "$HOME/.agents/AGENTS.md" "$HOME/.agents/AGENTS.md.bak.$(date +%s)"
  fi
  rm -f "$HOME/.agents/AGENTS.md"

  # The Herdr app keeps its own layouts and mods beside ours. mods/tui itself
  # stays one folder link: the app refuses a mod whose files link outside its
  # folder, which rules out --no-folding. Ours replaces the whole keymap, so
  # Omarchy's plain keys.json goes.
  mkdir -p "$HOME/.config/herdr-app/layouts" "$HOME/.config/herdr-app/mods"
  rm -f "$HOME/.config/herdr-app/keys.json"

  cd "$DOTFILES_DIR/config"
  stow --restow -t "$HOME" "${STOW_PACKAGES[@]}"
  cd "$HOME"
  print_ok "Stowed: ${STOW_PACKAGES[*]}"

  # The Herdr app's tui layout uses the Omarchy theme, which Omarchy writes
  # into ~/.config/herdr-app only once that folder exists: Stow just created
  # it, so render the theme now.
  omarchy-theme-refresh

  # Omarchy links each agent harness's global instructions (~/.claude/CLAUDE.md,
  # OpenCode's AGENTS.md, ...) to the stowed ~/.agents/AGENTS.md.
  omarchy-agent-instructions
}

# Use the chromium-theme package's extension instead of the single color Omarchy
# sets by policy, which Chromium always lightens to gray or blue.
setup_chromium_theme() {
  print_substep "Setting up the Chromium theme"
  load_chromium_theme_extension
  disable_chromium_color_policy
}

# Chromium uses only the last --load-extension, so the theme joins the line that
# loads Omarchy's extensions, when there is one. Omarchy's migrations edit this
# file too, so it is changed in place rather than stowed.
load_chromium_theme_extension() {
  local flags_file="$HOME/.config/chromium-flags.conf"
  local theme_dir="$HOME/.config/chromium-theme"

  touch "$flags_file"
  if grep -qF "$theme_dir" "$flags_file"; then
    print_ok "Theme extension already in $flags_file"
    return
  fi

  if grep -q '^--load-extension=' "$flags_file"; then
    sed -i "s|^--load-extension=.*|&,$theme_dir|" "$flags_file"
  else
    printf '%s\n' "--load-extension=$theme_dir" >> "$flags_file"
  fi
  print_ok "Theme extension added to $flags_file"
}

# A color set by policy wins over any theme. Omarchy rewrites its color.json on
# every theme change, so a file that sorts after it blanks the color instead.
# Copied, not linked: a link into $HOME would let any program change the policy.
disable_chromium_color_policy() {
  local template="$DOTFILES_DIR/templates/chromium/zz-theme.json"
  local policy_file=/etc/chromium/policies/managed/zz-theme.json

  sudo install -D -m 0644 -o root -g root -T "$template" "$policy_file"
  print_ok "Omarchy's Chromium color policy is off"
}

# Install every AGENT_SKILLS entry, at its pinned commit, into every
# AGENT_HARNESSES harness. The skills CLI keeps one copy in ~/.agents/skills
# and links it where a harness needs it. Installed skills aren't skipped:
# re-adding applies a bumped commit and reaches a newly listed harness.
install_agent_skills() {
  local entry skill repo commit
  for entry in "${AGENT_SKILLS[@]}"; do
    read -r skill repo commit <<< "$entry"
    if [[ ! $commit =~ ^[0-9a-f]{40}$ ]]; then
      echo "AGENT_SKILLS: '$entry' needs a full commit SHA" >&2
      return 1
    fi

    print_step "Installing via skills: $skill"
    mise exec -- npx --yes "skills@$SKILLS_CLI_VERSION" add "$repo#$commit" \
      --skill "$skill" \
      --global \
      --agent "${AGENT_HARNESSES[@]}" \
      --yes
  done
}

# Merge templates/ into the files Claude Code and the Herdr app rewrite
# themselves; refresh-templates (bin package) owns the merge.
merge_app_templates() {
  print_substep "Merging the app templates"
  "$DOTFILES_DIR/config/bin/.local/bin/refresh-templates"
}

# The `hypr` package only carries personal overrides (looknfeel + input +
# bindings + monitors + xdph, plus the ported per-monitor workspace toggle), so
# stow it without wiping ~/.config/hypr: Omarchy's other Hyprland files stay
# managed by Omarchy.
stow_hypr_overrides() {
  print_substep "Stowing Hyprland overrides"
  rm -f "$HOME/.config/hypr/input.lua" "$HOME/.config/hypr/looknfeel.lua" \
    "$HOME/.config/hypr/bindings.lua" "$HOME/.config/hypr/monitors.lua" \
    "$HOME/.config/hypr/xdph.conf"
  cd "$DOTFILES_DIR/config"
  stow --restow -t "$HOME" hypr
  cd "$HOME"
  command -v hyprctl >/dev/null && hyprctl reload >/dev/null 2>&1 || true
}

# The analog card exposes the internal and headset mics as ports of one source,
# so the Omarchy audio panel cannot list the headset mic separately. ACP's
# auto-port does not restore the port after a replug on this codec, so a small
# user service follows the headphone jack and sets the source port explicitly.
# Install it even when the headset is unplugged: the port may only appear on
# plug, and the service waits for it.
setup_headset_mic() {
  print_substep "Installing the headset-mic helper"
  cd "$DOTFILES_DIR/config"
  stow --restow -t "$HOME" wireplumber
  cd "$HOME"

  systemctl --user daemon-reload
  systemctl --user enable --now omarchy-headset-mic.service
  systemctl --user restart omarchy-headset-mic.service
}

# The Intel HDA card offers analog and HDMI as mutually exclusive profiles, so
# an attached display has no sink for the Omarchy audio panel to list. The
# `alsa-card-profile` package adds a combined profile to the card's profile set;
# ACP reads that set when the card is created and WirePlumber restores the
# stored analog profile over the higher-priority combined one, so restart
# WirePlumber and select the combined profile once. That choice is stored, so it
# is restored on later boots.
setup_hdmi_audio() {
  print_substep "Installing the combined analog + HDMI audio profile"
  cd "$DOTFILES_DIR/config"
  stow --restow -t "$HOME" alsa-card-profile
  cd "$HOME"

  systemctl --user restart wireplumber

  local card combined
  combined="output:analog-stereo+output:hdmi-stereo+input:analog-stereo"
  for _ in {1..20}; do
    card=$(pactl --format=json list cards 2>/dev/null |
      jq -r --arg profile "$combined" \
        '.[] | select(.profiles[$profile].available == true) | .name' |
      head -n1) || true
    if [[ -n $card ]]; then
      break
    fi
    sleep 0.5
  done

  if [[ -z $card ]]; then
    print_substep "Combined profile not available now; profiles left as they are"
    return 0
  fi

  pactl set-card-profile "$card" "$combined"
}

# =============================================================================
# Main Script Execution
# =============================================================================

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  if ! command -v omarchy &>/dev/null; then
    echo "Error: this script must run on an Omarchy system, 'omarchy' not found." >&2
    exit 1
  fi

  print_header "OMARCHY PERSONAL SETUP"
  show_banner

  # -- Update Omarchy --
  # Refresh the Omarchy checkout and package repos before installing anything:
  # a stale sync DB makes omarchy-pkg-add fail to find current packages.
  print_header "UPDATING OMARCHY"
  omarchy-update

  # multilib is enabled by Omarchy's base install (default/pacman/pacman-*.conf
  # ships it; install/post-install/pacman.sh copies the file in place).

  # -- Remove Preinstalls --
  clean_omarchy_preinstalls

  # -- Install Packages --
  install_omarchy_packages
  install_mise_toolchains
  install_and_setup_mega
  install_and_setup_tailscale
  setup_omarchy_docker
  install_owned_plugins

  # -- Configuration --
  print_header "CONFIGURATION"
  # The personal Git identity is already set by Omarchy's install/user/git.sh.
  setup_work_git_identity
  check_or_clone_dotfiles
  # Stow only the packages that apply to Omarchy (see STOW_PACKAGES); this
  # also removes the old .config entries Omarchy shipped so stow does not
  # conflict, plus the dirs for apps we no longer install here.
  stow_personal_dotfiles
  merge_app_templates
  install_agent_skills
  stow_hypr_overrides
  setup_headset_mic
  setup_hdmi_audio
  setup_chromium_theme
  # Mega's user systemd unit was just stowed into ~/.config/systemd/user;
  # enable + start it now that the file is in place.
  if command -v mega-cmd &>/dev/null; then
    systemctl --user enable --now mega-cmd
  fi
  # rnvim drops omarchy-nvim and replaces ~/.config/nvim with the user's
  # rnvim setup.
  install_rnvim
  # Install kitty as the Omarchy default terminal; runs after stow so the
  # stowed kitty.conf wins over Omarchy's default one.
  print_step "Installing via omarchy-install-terminal: kitty"
  omarchy-install-terminal kitty
  # swaync and the battery-warning timer are not used here: Omarchy handles
  # notifications and low-battery warnings with its own shell.
  setup_omarchy_bar_clock
  setup_omarchy_defaults
  setup_omarchy_1password_browsers
  # zsh last: it appends to ~/.zshrc, so anything that ever wanted to
  # touch the file would land in a clean spot.
  setup_omarchy_zsh

  print_done "SETUP COMPLETE!"
fi
