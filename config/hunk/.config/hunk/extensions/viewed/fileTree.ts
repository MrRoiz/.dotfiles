// Lays files out as a folder tree, folders and files in the order their paths
// first appear. A folder whose only child is a folder shares its row
// (`config/hunk/`), as Hunk's own files pane does. Merging is decided on the
// whole review, so a folder looks the same in every group that shows a part.
import type { ExtensionDiffFile } from "hunkdiff/extension";

export type TreeRow =
  | { kind: "folder"; key: string; depth: number; name: string; files: ExtensionDiffFile[] }
  | { kind: "file"; key: string; depth: number; name: string; file: ExtensionDiffFile };

interface FolderNode {
  name: string;
  path: string;
  children: TreeNode[];
}

type TreeNode = { kind: "folder"; folder: FolderNode } | { kind: "file"; file: ExtensionDiffFile };

/** Rows for `files`, merging folders the way the tree of `allFiles` merges them. */
export function buildTreeRows(
  files: readonly ExtensionDiffFile[],
  allFiles: readonly ExtensionDiffFile[],
): TreeRow[] {
  const mergedFolderPaths = new Set<string>();
  collectMergedFolders(buildTree(allFiles), mergedFolderPaths);

  const rows: TreeRow[] = [];
  appendRows(buildTree(files), 0, mergedFolderPaths, rows);
  return rows;
}

function buildTree(files: readonly ExtensionDiffFile[]) {
  const root: FolderNode = { name: "", path: "", children: [] };

  for (const file of files) {
    const folderNames = file.path.split("/").slice(0, -1);
    let parent = root;
    for (const name of folderNames) {
      parent = childFolder(parent, name);
    }
    parent.children.push({ kind: "file", file });
  }

  return root;
}

function childFolder(parent: FolderNode, name: string) {
  for (const child of parent.children) {
    if (child.kind === "folder" && child.folder.name === name) return child.folder;
  }

  const folder: FolderNode = { name, path: `${parent.path}${name}/`, children: [] };
  parent.children.push({ kind: "folder", folder });
  return folder;
}

// A folder merges into its row's next folder when, in the whole review, that
// folder is its only child.
function collectMergedFolders(parent: FolderNode, mergedFolderPaths: Set<string>) {
  for (const child of parent.children) {
    if (child.kind !== "folder") continue;

    if (hasOnlyAFolder(child.folder)) mergedFolderPaths.add(child.folder.path);
    collectMergedFolders(child.folder, mergedFolderPaths);
  }
}

function hasOnlyAFolder(folder: FolderNode) {
  return folder.children.length === 1 && folder.children[0].kind === "folder";
}

function appendRows(
  parent: FolderNode,
  depth: number,
  mergedFolderPaths: ReadonlySet<string>,
  rows: TreeRow[],
) {
  for (const child of parent.children) {
    if (child.kind === "file") {
      const name = child.file.path.split("/").at(-1) ?? child.file.path;
      rows.push({ kind: "file", key: child.file.id, depth, name, file: child.file });
      continue;
    }

    // Merge a chain of single-folder folders into one row.
    let folder = child.folder;
    let name = `${folder.name}/`;
    while (mergedFolderPaths.has(folder.path)) {
      const onlyChild = folder.children[0];
      if (folder.children.length !== 1 || onlyChild.kind !== "folder") break;

      folder = onlyChild.folder;
      name += `${folder.name}/`;
    }

    rows.push({ kind: "folder", key: folder.path, depth, name, files: filesUnder(folder) });
    appendRows(folder, depth + 1, mergedFolderPaths, rows);
  }
}

function filesUnder(folder: FolderNode): ExtensionDiffFile[] {
  return folder.children.flatMap((child) => (child.kind === "file" ? [child.file] : filesUnder(child.folder)));
}
