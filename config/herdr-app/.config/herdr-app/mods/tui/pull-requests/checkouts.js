// The git checkouts a space has open: the one each terminal's folder is in,
// or, for a folder outside any repo, the ones directly inside it (a folder
// holding one worktree per repo).
import { exec, panes } from "herdr";

const GIT_ENTRY = "/.git";

// The folders the space's terminals are in, each once.
export function openFolders(space) {
  const tabIds = new Set(space.tabs.map((tab) => tab.id));
  const folders = panes()
    .filter((pane) => tabIds.has(pane.tab) && pane.cwd)
    .map((pane) => pane.cwd);

  return [...new Set(folders)];
}

// The checkouts of `folders` on `machine` (null for this one), each once, as
// { root, branch }. One on no branch (a detached HEAD) is left out.
export async function findCheckouts({ folders, machine }) {
  const rootsByFolder = await Promise.all(folders.map((folder) => checkoutRoots({ folder, machine })));
  const roots = [...new Set(rootsByFolder.flat())];
  const checkouts = await Promise.all(roots.map(async (root) => {
    const branch = await currentBranch({ root, machine });
    return { root, branch };
  }));

  return checkouts.filter(({ branch }) => branch !== "");
}

async function checkoutRoots({ folder, machine }) {
  const enclosing = await exec("git", ["-C", folder, "rev-parse", "--show-toplevel"], { on: machine });
  if (enclosing.code === 0) return [enclosing.stdout.trim()];

  // Its exit code is not checked: a folder that is gone or partly unreadable
  // has no more checkouts to show.
  const inside = await exec(
    "find",
    [folder, "-mindepth", "2", "-maxdepth", "2", "-name", ".git"],
    { on: machine },
  );
  return inside.stdout
    .split("\n")
    .filter((path) => path.endsWith(GIT_ENTRY))
    .map((path) => path.slice(0, -GIT_ENTRY.length))
    .sort();
}

// The branch checked out at `root`, or "" on a detached HEAD.
async function currentBranch({ root, machine }) {
  const result = await exec("git", ["-C", root, "branch", "--show-current"], { on: machine });
  if (result.code !== 0) throw new Error(`${result.stderr.trim()} (git branch in ${root})`);

  return result.stdout.trim();
}
