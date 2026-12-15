---
name: worktree-space
description: Put a change in its own git worktree, in one repo or several of a workspace folder, and open a Herdr space there. Use when asked to move a branch or PR to a worktree, start a change in isolation, or work on several repos at once.
---

# Worktree space

One change gets one Herdr space whose folder holds its worktrees. Commit,
push, stash and delete nothing.

## 1. Repos and branch

- **Repos:** the ones the change touches, decided from the task (the
  user's words, the ticket, the code it names), never from where the shell
  happens to be. The workspace is the folder that holds repos (such as
  `~/Work/acme`): the current folder, or the current repo's parent when it
  holds other repos. A repo with no workspace around it is the only repo.
  Check which repos hold the code the change needs (backend, web,
  infrastructure) and take all of them; when it is not clear, list the
  workspace's repos and ask.
- **Branch `B`,** one name for every repo: the user's (for a PR number or
  link, its `headRefName` from `gh pr view <pr>`); else the current repo's
  branch when it is not the default; else ask, following the names in
  `git branch -a`.
- **Per repo:** `git fetch origin`; default branch `D` is
  `git symbolic-ref --short refs/remotes/origin/HEAD` minus `origin/`
  (repos differ: `main`, `dev`).

Stop and ask if a repo is mid rebase, merge or cherry-pick, or if `git
worktree list` shows `B` checked out elsewhere (offer that folder instead).

## 2. Folders

`W` is `worktrees.directory` in `~/.config/herdr-app/settings.json`, default
`~/.herdr/worktrees` (where Herdr's New worktree puts them); `S` is `B` with
`/` as `-`.

- One repo: the worktree and the space folder are `W/<repo>/S`.
- Several: the space folder is `W/<workspace>/S`, each repo's worktree
  `W/<workspace>/S/<repo>`, so the agent sees sibling repos as in the
  workspace.

Stop if a worktree folder already exists.

## 3. A worktree per repo

- **`B` is checked out here** (moving a PR): the tree must be clean
  (`git status --porcelain` empty), else stop and ask. Free it with
  `git switch D` (`git switch --detach` if `D` is checked out elsewhere),
  then `git worktree add <dir> B`.
- **`B` exists,** locally or as `origin/B` (someone else's PR, say):
  `git worktree add <dir> B` (git tracks `origin/B` for a remote-only
  branch).
- **A PR from a fork** (`isCrossRepository` in `gh pr view`):
  `git worktree add --detach <dir> origin/D`, then `gh pr checkout <pr>` in
  `<dir>`.
- **New change:** `git worktree add -b B <dir> origin/D`. The main checkout
  and its uncommitted work stay as they are.

If a repo fails, stop and report which worktrees exist; don't roll back.

**Secrets.** A worktree gets no ignored files, and a 1Password `.env` is a
pipe (FIFO) that copying can't carry. Link each of the main checkout's pipes
(`find <repo> -name '.env*' -type p -not -path '*/node_modules/*'`) into the
worktree at the same path, with an absolute target; never read or copy them.
All checkouts then share one pipe: of two reads at the same moment, one gets
an empty file with no error.

## 4. Ticket

Only when the change has a ticket: a key or link in the task, or a key in
`B` (`feature/abc-123-fix-login` → `ABC-123`), from a tracker this session
reaches through a connector or CLI (Linear, Jira, GitHub issues). Move it to
the team's started state (In Progress) unless it is already there or further
along, and assign it to the user when it has no assignee; never reassign
someone else's. With no ticket, do nothing; with no tool for its tracker,
skip and say so in the report.

## 5. Space and report

`herdr-app do space.new --name <name> --folder <space folder>`. The sidebar
already shows the branch under the name, so the name is short: the ticket key
when there is one (step 4), else the repo (or workspace) and `B`'s last
segment (`api login-fix`).

To start an agent there when asked, add `--argv` with the agent launched
through zsh, and `--task`: the user's request, plus these instructions. The
agent is the one the user names; for Claude it follows the space folder:
`claude` under `~/Projects`, the `claude-work` alias (the work account)
under `~/Work`. The app starts `--argv` in the login shell, bash, ignoring
herdr-core's `shell`; zsh makes the agent's shell tool and the shell left
after it exits zsh. The agent goes inside the command string, where zsh
expands aliases, and the app appends the task as `"$@"`:

```sh
--argv '["zsh", "-ic", "export SHELL=/usr/bin/zsh; claude-work \"$@\"; exec zsh -i", "zsh"]'
```

The instructions for the agent:

- Keep the space named `<name> - <status>` (`ABC-123 - Building`) while
  working, renaming it as the stage changes:
  - Planning: reading the code and deciding the change.
  - Building: writing the change.
  - Testing: running checks or the app.
  - Blocked: waiting on the user.
  - Watching PR: `/ship` or `/steward` has pushed and is waiting on CI
    and review.
  - Solving Comments: fixing review comments.
  - Solving Conflicts: rebasing onto the target branch.
  - Ready To Merge: checks pass and nothing is left to do.

  Rename only its own space, found by its terminal:
  `herdr-app do space.rename --id <id> --name '<name> - <status>'`, `<id>`
  being the space in `herdr-app ls` whose terminals include
  `$HC_TERMINAL_ID` (without `--id` it renames the focused space).
- When `.env` pipes were linked: they are shared with other checkouts, and
  a read at the same moment as another gets an empty file without an error.
  Start one server or container at a time; if one starts with missing
  config, restart it alone.
- When done, stop every server, container and watcher it started, and
  nothing else.

Report per repo its folder, which case of step 3 applied and what its main
checkout is on now and the `.env` pipes it linked, then the ticket's state
and assignee changes, the space and any agent started. With linked pipes,
warn that two checkouts starting their apps at the same moment can leave one
without config. In a workspace, say in one line why each repo left out was
not needed. Cleanup, once the work merges: close the space, then
`git worktree remove <dir>` in each repo.
