// A space's pull requests, under the agents in its sidebar box: one line per
// checkout whose branch has one, with its number, its repo and, in a word, its
// status.
import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme } from "herdr";
import {
  cellMetrics,
  highlightRow,
  BORDER_PX,
  DESTRUCTIVE_COLOR,
  ROW_PADDING_PX,
} from "../cells.js";
import { onClick } from "../clicks.js";
import { TUI_MOD } from "../overlay.js";

const ROW_PADDING_Y_PX = ROW_PADDING_PX / 2;
const ICON_SIZE_PX = 14;
const OPEN_ICON = iconPath("open");
const DRAFT_ICON = iconPath("draft");
const MERGED_ICON = iconPath("merged");
const COMMENT_ICON = iconPath("comment");

// Each status's icon, word and theme color; comments show their count beside a
// speech bubble instead of a word (pullRequestLook).
const STATUS_LOOKS = {
  failing: { icon: OPEN_ICON, word: "failing", color: "ansi1" },
  conflicts: { icon: OPEN_ICON, word: "conflicts", color: "ansi1" },
  changes: { icon: OPEN_ICON, word: "changes", color: "ansi1" },
  comments: { icon: OPEN_ICON, color: "ansi1" },
  running: { icon: OPEN_ICON, word: "running", color: "ansi3" },
  draft: { icon: DRAFT_ICON, word: "draft", color: "muted" },
  review: { icon: OPEN_ICON, word: "review", color: "accent" },
  ready: { icon: OPEN_ICON, word: "ready", color: "ansi2" },
  merged: { icon: MERGED_ICON, word: "merged", color: "ansi5" },
  closed: { icon: OPEN_ICON, word: "closed", color: "dim" },
};
const ERROR_LOOK = { icon: OPEN_ICON, word: "error", color: DESTRUCTIVE_COLOR };

// The rows for a space's feed `entries`, under a rule that sets them apart
// from its agents; none without entries.
export function pullRequestRows(entries) {
  if (!entries.length) return [];

  const rule = div()
    .h(BORDER_PX)
    .mx(ROW_PADDING_PX)
    .my(ROW_PADDING_Y_PX)
    .flex_none()
    .bg(theme().dim);
  const numberColumns = longestNumber(entries);
  const rows = entries.map((entry) => (
    entry.error ? errorRow(entry) : pullRequestRow({ ...entry, numberColumns })
  ));
  return [rule, ...rows];
}

// The characters the longest number takes, so that the repos line up.
function longestNumber(entries) {
  const lengths = entries
    .filter(({ pullRequest }) => pullRequest)
    .map(({ pullRequest }) => numberLabel(pullRequest.number).length);
  return Math.max(0, ...lengths);
}

function numberLabel(number) {
  return `#${number}`;
}

// A pull request; a click opens it in the browser.
function pullRequestRow({ id, pullRequest, numberColumns }) {
  const { repo, number, title, url } = pullRequest;
  const numberCell = div()
    .w(numberColumns * cellMetrics().charWidth)
    .flex_none()
    .text_color(theme().muted)
    .child(numberLabel(number));
  const row = statusRow({
    id,
    name: repo,
    leading: [numberCell],
    look: pullRequestLook(pullRequest),
    tooltip: title,
  });

  return onClick(highlightRow(row, false).cursor_pointer(), {
    id,
    handler: (_e, cx) => cx.open_url(url),
  });
}

// Its status's look, with how many comments wait when that is its status.
function pullRequestLook({ status, commentCount }) {
  const look = STATUS_LOOKS[status];
  if (status !== "comments") return look;
  return { ...look, wordIcon: COMMENT_ICON, word: String(commentCount) };
}

// A checkout that could not be asked about; its tooltip says why.
function errorRow({ id, name, error }) {
  const row = statusRow({ id, name, look: ERROR_LOOK, tooltip: error });
  return highlightRow(row, false);
}

// `leading` goes between the icon and the name.
function statusRow({ id, name, leading = [], look, tooltip }) {
  const t = theme();
  const color = t[look.color];
  const icon = (path) => svg(path).size(ICON_SIZE_PX).flex_none().text_color(color);

  return h_flex()
    .id(`pull-request-${id}`)
    .px(ROW_PADDING_PX)
    .py(ROW_PADDING_Y_PX)
    .gap(ROW_PADDING_PX)
    .flex_none()
    .items_center()
    .tooltip(tooltip)
    .child(icon(look.icon))
    .children(leading)
    .child(div().h(cellMetrics().line).flex_1().min_w(0).truncate().text_color(t.foreground).child(name))
    .when(look.wordIcon, (el) => el.child(icon(look.wordIcon)))
    .child(div().flex_none().text_color(color).child(look.word));
}

// An icon beside this file, by its path in the app's home.
function iconPath(name) {
  return `mods/${TUI_MOD}/pull-requests/${name}.svg`;
}
