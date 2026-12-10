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

## 4. Space and report

`herdr-app do space.new --name <name> --folder <space folder>`. The sidebar
already shows the branch under the name, so the name is short: the ticket key
when `B` holds one (`feature/abc-123-fix-login` → `ABC-123`), else the repo
(or workspace) and `B`'s last segment (`api login-fix`).

Report per repo its folder, which case of step 3 applied and what its main
checkout is on now, then the space. In a workspace, say in one line why
each repo left out was not needed. Cleanup, once the work merges: close the
space, then `git worktree remove <dir>` in each repo.
