// The files pane, in place of Hunk's: a viewed-progress bar, then the files
// split into "Not viewed" and "Viewed", each as a folder tree. Click a file
// to jump to it, or `F` to move through it by keyboard (`filesMode.ts`); the
// list follows the selection.
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { ExtensionDiffFile, ExtensionPaneProps, ExtensionPaneTheme } from "hunkdiff/extension";

import { buildTreeRows, type TreeRow } from "./fileTree";
import { getSidebarFocus, reportSidebar, subscribeSidebarFocus } from "./sidebarFocus";
import { getViewedPatches, isViewed, subscribe } from "./store";

const ROW_PADDING = 1;
const STATS_GAP = 1;
const INDENT_PER_DEPTH = "  ";
const FOCUS_MARKER = "▌";
const PROGRESS_FILLED = "█";
const PROGRESS_EMPTY = "░";

export function FilesPane({ files, selectedFileId, width, theme, actions }: ExtensionPaneProps) {
  const viewedPatches = useSyncExternalStore(subscribe, getViewedPatches);
  const focus = useSyncExternalStore(subscribeSidebarFocus, getSidebarFocus);
  // An OpenTUI ScrollBoxRenderable; the files pane recipe in Hunk's extension docs.
  const scrollRef = useRef<{ scrollChildIntoView(id: string): void } | null>(null);

  useEffect(() => {
    if (selectedFileId === null) return;
    scrollRef.current?.scrollChildIntoView(rowId(selectedFileId));
  }, [selectedFileId, viewedPatches]);

  const viewedFiles = files.filter((file) => isViewed(file, viewedPatches));
  const notViewedRows = buildTreeRows(
    files.filter((file) => !isViewed(file, viewedPatches)),
    files,
  );
  const viewedRows = buildTreeRows(viewedFiles, files);
  const sidebarFileIds = [...notViewedRows, ...viewedRows].flatMap((row) =>
    row.kind === "file" ? [row.file.id] : [],
  );

  useEffect(() => reportSidebar(sidebarFileIds, selectedFileId));

  useEffect(() => {
    if (focus.request) actions.selectFile(focus.request.fileId);
  }, [focus.request]);

  const renderRow = (row: TreeRow) => {
    if (row.kind === "folder") {
      return <FolderRow key={row.key} name={row.name} depth={row.depth} width={width} theme={theme} />;
    }

    return (
      <FileRow
        key={row.key}
        file={row.file}
        name={row.name}
        depth={row.depth}
        isSelected={row.file.id === selectedFileId}
        isFocused={focus.isFocused}
        isFileViewed={isViewed(row.file, viewedPatches)}
        width={width}
        theme={theme}
        onSelect={() => actions.selectFile(row.file.id)}
      />
    );
  };

  return (
    <box style={{ width: "100%", height: "100%", flexDirection: "column", backgroundColor: theme.panel }}>
      <ProgressBar viewedCount={viewedFiles.length} total={files.length} width={width} theme={theme} />
      <scrollbox
        ref={scrollRef}
        style={{ flexGrow: 1 }}
        focused={false}
        scrollY={true}
        rootOptions={{ backgroundColor: theme.panel }}
        wrapperOptions={{ backgroundColor: theme.panel }}
        viewportOptions={{ backgroundColor: theme.panel }}
        contentOptions={{ backgroundColor: theme.panel }}
        verticalScrollbarOptions={{ visible: false }}
        horizontalScrollbarOptions={{ visible: false }}
      >
        <box style={{ width: "100%", flexDirection: "column", backgroundColor: theme.panel }}>
          <GroupHeader title="Not viewed" count={files.length - viewedFiles.length} theme={theme} />
          {notViewedRows.map(renderRow)}
          <GroupHeader title="Viewed" count={viewedFiles.length} theme={theme} />
          {viewedRows.map(renderRow)}
        </box>
      </scrollbox>
    </box>
  );
}

function ProgressBar(props: { viewedCount: number; total: number; width: number; theme: ExtensionPaneTheme }) {
  const { viewedCount, total, width, theme } = props;
  const label = ` ${viewedCount}/${total} viewed`;
  const barWidth = Math.max(0, width - label.length - 2 * ROW_PADDING);
  const filledWidth = total === 0 ? 0 : Math.round((viewedCount / total) * barWidth);

  return (
    <box style={{ height: 1, flexDirection: "row", paddingLeft: ROW_PADDING, backgroundColor: theme.panel }}>
      <FixedText text={PROGRESS_FILLED.repeat(filledWidth)} color={theme.accent} background={theme.panel} />
      <FixedText text={PROGRESS_EMPTY.repeat(barWidth - filledWidth)} color={theme.border} background={theme.panel} />
      <FixedText text={label} color={theme.muted} background={theme.panel} />
    </box>
  );
}

function GroupHeader(props: { title: string; count: number; theme: ExtensionPaneTheme }) {
  const { title, count, theme } = props;

  return (
    <box style={{ height: 1, flexDirection: "row", paddingLeft: ROW_PADDING, marginTop: 1, backgroundColor: theme.panel }}>
      <FixedText text={title} color={theme.accent} background={theme.panel} />
      <FixedText text={` ${count}`} color={theme.muted} background={theme.panel} />
    </box>
  );
}

function FolderRow(props: { name: string; depth: number; width: number; theme: ExtensionPaneTheme }) {
  const { name, depth, width, theme } = props;
  const indent = INDENT_PER_DEPTH.repeat(depth);
  const nameWidth = width - 2 * ROW_PADDING - indent.length;

  return (
    <box style={{ height: 1, flexDirection: "row", paddingLeft: ROW_PADDING, backgroundColor: theme.panel }}>
      <FixedText text={`${indent}${truncateStart(name, nameWidth)}`} color={theme.muted} background={theme.panel} />
    </box>
  );
}

function FileRow(props: {
  file: ExtensionDiffFile;
  name: string;
  depth: number;
  isSelected: boolean;
  isFocused: boolean;
  isFileViewed: boolean;
  width: number;
  theme: ExtensionPaneTheme;
  onSelect: () => void;
}) {
  const { file, name, depth, isSelected, isFocused, isFileViewed, width, theme, onSelect } = props;
  const marker = isSelected && isFocused ? FOCUS_MARKER : " ";
  const indent = INDENT_PER_DEPTH.repeat(depth);
  const background = isSelected ? theme.selectedHunk : theme.panel;
  const status = fileStatus(file, theme);
  const additions = `+${file.stats.additions}`;
  const deletions = `-${file.stats.deletions}`;
  const statsWidth = additions.length + 1 + deletions.length;
  const nameWidth = width - 2 * ROW_PADDING - indent.length - status.letter.length - 1 - STATS_GAP - statsWidth;

  return (
    <box
      id={rowId(file.id)}
      style={{ height: 1, flexDirection: "row", paddingRight: ROW_PADDING, backgroundColor: background }}
      onMouseUp={onSelect}
    >
      {/* The focus marker takes the left padding's cell. */}
      <FixedText text={marker} color={theme.accent} background={background} />
      <FixedText text={`${indent}${status.letter} `} color={status.color} background={background} />
      <FixedText
        text={truncateStart(name, nameWidth).padEnd(nameWidth + STATS_GAP)}
        color={isFileViewed ? theme.muted : theme.text}
        background={background}
      />
      <FixedText text={additions} color={theme.badgeAdded} background={background} />
      <FixedText text={` ${deletions}`} color={theme.badgeRemoved} background={background} />
    </box>
  );
}

// A text exactly as wide as its content: OpenTUI measures a text once, so a
// flexible width keeps its first size when the content changes.
function FixedText(props: { text: string; color: string; background: string }) {
  const { text, color, background } = props;
  return <text content={text} style={{ width: text.length, flexShrink: 0, fg: color, bg: background }} />;
}

function fileStatus(file: ExtensionDiffFile, theme: ExtensionPaneTheme) {
  if (file.isUntracked) return { letter: "?", color: theme.fileUntracked };

  switch (file.changeType) {
    case "new":
      return { letter: "A", color: theme.fileNew };
    case "deleted":
      return { letter: "D", color: theme.fileDeleted };
    case "rename-pure":
    case "rename-changed":
      return { letter: "R", color: theme.fileRenamed };
    default:
      return { letter: "M", color: theme.fileModified };
  }
}

// Keeps the file name, the end a reader looks for, when the path is too long.
function truncateStart(text: string, maxWidth: number) {
  if (text.length <= maxWidth) return text;
  if (maxWidth <= 1) return "…".slice(0, maxWidth);
  return `…${text.slice(text.length - maxWidth + 1)}`;
}

function rowId(fileId: string) {
  return `viewed-row-${fileId}`;
}
