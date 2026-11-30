---
name: solve-conflicts
description: Rebase the current branch onto its target, resolve the conflicts, then have a fresh subagent confirm nothing changed functionally. Use when asked to solve, resolve or fix conflicts, or to rebase or update a conflicting branch. Rebase only — never merges.
---

# Solve conflicts

Conflicts are resolved by a rebase and nothing else: no `git merge`, no
`git pull` without `--rebase`, no merge commits, no blanket `-X ours`/`-X
theirs`, no `-i`. Nothing is pushed unless the user asks, and then only with
`--force-with-lease`.

## 1. Record the first state

Stop and ask if the working tree is dirty or a rebase or merge is in progress;
never stash or discard on your own.

The target is the argument, else the PR/MR's base branch, else the default
branch (`git symbolic-ref refs/remotes/origin/HEAD`); on the default branch
itself, its upstream (`@{upstream}`). Run `git fetch` and record, as SHAs:

- `OLD_TIP` — `git rev-parse HEAD`
- `OLD_BASE` — `git merge-base HEAD <target>`
- `NEW_BASE` — `git rev-parse <target>`

`OLD_TIP` is the way back (`git reset --hard OLD_TIP`, only with approval).

## 2. Rebase and resolve

```bash
git -c merge.conflictStyle=zdiff3 rebase <target>
```

For each stop, read both intents before editing:

- The commit being replayed: `git show REBASE_HEAD`.
- What upstream did to the file: `git log -p OLD_BASE..NEW_BASE -- <file>`.

Resolve so the result holds upstream's change **and** the commit's change,
adapted to each other (a renamed symbol, a moved block). Never drop either
side to make the conflict go away, and add nothing neither side had. When the
two intents truly contradict, stop and ask. Remove every marker, `git add` the
files and `GIT_EDITOR=true git rebase --continue`. Use `--skip` only when
upstream already contains the commit's change, and say so.

When the rebase finishes:

- `git diff --check NEW_BASE HEAD` shows no leftover markers.
- Run the project's formatter, linter and tests on the touched files; a
  failure is a resolution problem until shown otherwise.

## 3. Validate with a fresh subagent

Launch one fresh, general subagent — not a fork, so it judges the result
without your reasoning. Give it only the SHAs (`OLD_BASE`, `OLD_TIP`,
`NEW_BASE`, `NEW_TIP` = `git rev-parse HEAD`), the files that conflicted, and
this task:

> Read-only: change no file, ref or state. Decide whether the rebased branch
> `NEW_BASE..NEW_TIP` makes the same functional change as the original branch
> `OLD_BASE..OLD_TIP`, on top of upstream's changes `OLD_BASE..NEW_BASE`.
>
> 1. `git merge-tree --write-tree NEW_BASE OLD_TIP` gives tree `T` (first
>    output line). `git diff --stat T NEW_TIP` must list only conflicted
>    files; explain any other file.
> 2. For each conflicted file compare `git diff OLD_BASE OLD_TIP -- <file>`
>    with `git diff NEW_BASE NEW_TIP -- <file>`: every change of the original
>    is still there (adapted only where upstream moved or renamed things),
>    nothing new was added, and nothing from
>    `git diff OLD_BASE NEW_BASE -- <file>` was reverted.
> 3. `git range-diff OLD_BASE..OLD_TIP NEW_BASE..NEW_TIP`: every original
>    commit maps to a rebased one; a dropped commit is fine only if upstream
>    already contains its change.
> 4. Lines the branch adds that still use a symbol, path, key or API that
>    upstream renamed or removed — a conflict-free break.
>
> Reply with a verdict, `EQUIVALENT` or `DIFFERS`, then one finding per
> difference: `file:line`, what changed in behaviour, and the commands and
> output that prove it.

Without subagent support, run the checks yourself and say the validation was
not independent.

## 4. Report

Check each finding yourself; drop false positives with why. A real difference
is a hard stop: show it and ask whether to fix it or redo the rebase from
`OLD_TIP` — never patch it with a new commit on top. Report the target, the
commits replayed and dropped, how each conflicted file was resolved, the
check results and the subagent's verdict. Push only if asked.
