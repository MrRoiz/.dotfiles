// The TUI sidebar: spaces as [folder, name, state, tab count] / [branch] rows,
// ordered by dragging, and agents as cards: the harness's icon as an avatar (Claude Code's mascot,
// acting out the agent's status) beside [space, state] / [title] /
// [harness · status].
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, agents, run, setAgentOrder, theme } from "herdr";
import {
  cellMetrics,
  statusSymbol,
  statusColor,
  sectionHeading,
  highlightRow,
  branchLabel,
  ROW_PADDING_PX,
  ACCENT_BAR_PX,
} from "./cells.js";
import { programIcon, hasAgentIcon, isMascot, iconColumnWidth } from "./icons/program-icon.js";
import { stripTitle } from "./titles.js";
import { openContextMenu } from "./overlay.js";
import { Reorder } from "./reorder.js";

// Nerd Font glyphs for the headings (nf-fa-folder, nf-md-robot).
const SPACES_ICON = "";
const AGENTS_ICON = "\u{f06a9}";
// A space's marker before its name: a folder outline, open while the space
// is shown (nf-md-folder_outline, nf-md-folder_open_outline), in a column
// this many cells wide.
const SPACE_MARKER = "\u{f0256}";
const ACTIVE_SPACE_MARKER = "\u{f0dcf}";
const SPACE_MARKER_CELLS = 2;
const CARD_PADDING_Y_PX = ROW_PADDING_PX / 2;
// Where a row's text starts: past the accent bar and the row's padding.
const TEXT_INSET_PX = ACCENT_BAR_PX + ROW_PADDING_PX;
// The avatar is a line and a half high, in a column that holds any icon, so
// the text beside it never moves. The mascot keeps to the column's right
// edge, where centering could split its pixels; other icons sit centered.
const AVATAR_LINES = 1.5;
const STATUS_SEPARATOR = " · ";
const NO_AGENTS = "no agents running";

// The agent order last handed to the app, so it is set only when it changes.
let sharedAgentOrder = "";

export class SpacesList {
  constructor() {
    this.reorder = new Reorder({
      axis: "y",
      move: ({ id, index }) => run("space.move", { id, index }),
    });
  }

  render() {
    const all = spaces();
    const rows = all.map((space, index) => this.reorder.item(spaceRow(space), { id: space.id, index }));

    return this.reorder.list(v_flex()
      .id("tui-spaces")
      .size_full()
      .overflow_y_scrollbar()
      .child(listHeading({ icon: SPACES_ICON, text: "spaces", count: all.length }))
      .children(rows));
  }
}

export function agentsList() {
  const t = theme();
  const { line } = cellMetrics();
  const all = agents();
  shareAgentOrder(all);
  const empty = div().h(line).pl(TEXT_INSET_PX).text_color(t.dim).child(NO_AGENTS);

  return v_flex()
    .id("tui-agents")
    .size_full()
    .overflow_y_scrollbar()
    .child(listHeading({ icon: AGENTS_ICON, text: "agents", count: all.length }))
    .when(!all.length, (el) => el.child(empty))
    .children(all.map(agentCard));
}

// Hands the app the sidebar's agent order (for its next and previous agent)
// when it has changed.
function shareAgentOrder(all) {
  const order = all.map((agent) => agent.address);
  const orderKey = order.join("\n");
  if (orderKey === sharedAgentOrder) return;

  sharedAgentOrder = orderKey;
  setAgentOrder(order);
}

// A list's heading with its icon, lined up with the text of the rows under it.
function listHeading({ icon, text, count }) {
  return div()
    .pt(ROW_PADDING_PX)
    .pl(TEXT_INSET_PX)
    .pr(ROW_PADDING_PX)
    .child(sectionHeading({ text: `${icon} ${text}`, count }));
}

// A space: its folder marker, name, state and tab count, then its branch.
// Right-click opens its menu.
function spaceRow(space) {
  const t = theme();
  const { line, charWidth } = cellMetrics();
  const markerWidth = SPACE_MARKER_CELLS * charWidth;
  // The branch line starts under the name, past the marker and its gap.
  const branchIndent = markerWidth + ROW_PADDING_PX;
  const marker = div()
    .flex_none()
    .w(markerWidth)
    .text_color(space.active ? t.accent : t.dim)
    .child(space.active ? ACTIVE_SPACE_MARKER : SPACE_MARKER);
  const name = div().flex_1().truncate().text_color(space.active ? t.foreground : t.muted).child(space.name);
  const tabCount = div().flex_none().text_color(t.dim).child(String(space.tabs.length));
  const branch = div().h(line).pl(branchIndent).truncate().text_color(t.dim).child(branchLabel(space));
  const heading = h_flex()
    .h(line)
    .gap(ROW_PADDING_PX)
    .items_center()
    .child(marker)
    .child(name)
    .when(space.status !== null, (el) => el.child(statusSymbol(space.status)))
    .child(tabCount);
  const row = v_flex().id(`space-${space.id}`).px(ROW_PADDING_PX).py(CARD_PADDING_Y_PX).flex_none();

  return highlightRow(row, space.active)
    .on_click(() => run("space.select", { id: space.id }))
    .on_mouse_down("right", (_e, cx) => {
      cx.stop_propagation();
      openContextMenu({ tab: "space", target: { id: space.id } });
    })
    .child(heading)
    .when(Boolean(space.branch), (el) => el.child(branch));
}

// An agent: its avatar beside its space and state, its title, then its
// harness and status in the status's color.
function agentCard(agent) {
  const t = theme();
  const { line } = cellMetrics();
  const program = agent.program;
  const avatarSize = Math.round(line * AVATAR_LINES);
  const icon = () => programIcon({
    program,
    color: t.muted,
    status: agent.status,
    key: agent.address,
    size: avatarSize,
  });

  const avatarColumn = div()
    .flex_none()
    .w(iconColumnWidth(avatarSize))
    .flex()
    .items_center()
    .when(hasAgentIcon(program), (el) => el.child(icon()));
  const avatar = isMascot(program) ? avatarColumn.justify_end() : avatarColumn.justify_center();
  const space = div().flex_1().truncate().font_bold().text_color(t.foreground).child(agent.space_name);
  const title = div().h(line).truncate().text_color(t.muted).child(stripTitle(agent.title));
  const status = () => [
    div().flex_none().text_color(t.dim).child(STATUS_SEPARATOR),
    div().truncate().text_color(statusColor(agent.status)).child(agent.status),
  ];
  const harness = h_flex()
    .h(line)
    .min_w(0)
    .child(div().flex_none().text_color(t.dim).child(program.name))
    .when(Boolean(agent.status), (el) => el.children(status()));
  const heading = h_flex()
    .h(line)
    .gap(ROW_PADDING_PX)
    .items_center()
    .child(space)
    .child(statusSymbol(agent.status));
  const text = v_flex()
    .flex_1()
    .min_w(0)
    .child(heading)
    .child(title)
    .child(harness);
  const card = h_flex()
    .id(`agent-${agent.address}`)
    .px(ROW_PADDING_PX)
    .py(CARD_PADDING_Y_PX)
    .gap(ROW_PADDING_PX)
    .flex_none()
    .items_center();

  return highlightRow(card, agent.focused)
    .on_click(() => run("agent.focus", { terminal: agent.address }))
    .child(avatar)
    .child(text);
}
