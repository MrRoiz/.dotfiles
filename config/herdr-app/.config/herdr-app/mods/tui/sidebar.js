// The TUI sidebar: one box per space, its name and tab count set into the top
// border, with its agents inside, ordered by dragging a space. An agent is the
// harness's icon as an avatar (Claude Code's mascot, acting out the agent's
// status) beside [name, state] / [detail]. A space without agents shows its
// terminal in a dimmer row of the same shape. Its pull requests come last.
// Bit, the mascot, lives in the room left under the boxes.
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, agents, panes, run, setAgentOrder, theme } from "herdr";
import {
  cellMetrics,
  statusSymbol,
  sectionHeading,
  highlightRow,
  borderLabel,
  ROW_PADDING_PX,
  ACCENT_BAR_PX,
  BORDER_PX,
  FRAME_RADIUS_PX,
} from "./cells.js";
import { onClick } from "./clicks.js";
import { Mascots } from "./icons/mascots.js";
import { programIcon, hasAgentIcon, isMascot, iconColumnWidth } from "./icons/program-icon.js";
import { stripTitle, dropSharedTicket } from "./titles.js";
import { openContextMenu } from "./overlay.js";
import { PullRequestFeed } from "./pull-requests/feed.js";
import { pullRequestRows } from "./pull-requests/rows.js";
import { Reorder } from "./reorder.js";
import { Bit } from "./bit/bit.js";

// Nerd Font glyph for the heading (nf-fa-folder).
const SPACES_ICON = "";
const COUNT_SEPARATOR = " · ";
const ROW_PADDING_Y_PX = ROW_PADDING_PX / 2;
// From a box's side to the labels set into its top border.
const LABEL_INSET_PX = 8;
// Where a row's text starts: past the accent bar and the row's padding.
const TEXT_INSET_PX = ACCENT_BAR_PX + ROW_PADDING_PX;
// The avatar is a line and a half high, in a column that holds any icon, so
// the text beside it never moves. The mascot keeps to the column's right
// edge, where centering could split its pixels; other icons sit centered.
const AVATAR_LINES = 1.5;

// The agent order last handed to the app, so it is set only when it changes.
let sharedAgentOrder = "";

export class SpacesList {
  constructor(cx) {
    this.pullRequests = new PullRequestFeed(cx);
    this.mascots = new Mascots(cx, { size: avatarHeight });
    this.bit = cx.new(Bit);
    this.reorder = new Reorder({
      axis: "y",
      move: ({ id, index }) => run("space.move", { id, index }),
    });
  }

  render() {
    const allSpaces = spaces();
    const allAgents = agents();
    // Read once: each call copies every pane.
    const allPanes = panes();
    shareAgentOrder(allAgents);

    const boxes = allSpaces.map((space, index) => {
      const spaceAgents = allAgents.filter((agent) => agent.space === space.id);
      const rows = spaceAgents.length
        ? spaceAgents.map((agent) => agentRow({ agent, space, mascots: this.mascots }))
        : terminalRows(space, allPanes);
      const pullRequests = pullRequestRows(this.pullRequests.entries(space));
      const box = spaceBox(space, [...rows, ...pullRequests]);
      return this.reorder.item(box, { id: space.id, index });
    });

    return this.reorder.list(v_flex()
      .id("tui-spaces")
      .size_full()
      .overflow_y_scrollbar()
      .child(listHeading({ spaceCount: allSpaces.length, agentCount: allAgents.length }))
      .children(boxes)
      .child(bitRoom(this.bit)));
  }
}

// The room left under the boxes, for Bit to draw in.
function bitRoom(bit) {
  return div().flex_1().min_h_0().child(bit);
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

// The list's heading with both counts.
function listHeading({ spaceCount, agentCount }) {
  const count = `${spaceCount}${COUNT_SEPARATOR}${agentCount}`;

  return div()
    .pt(ROW_PADDING_PX)
    .pl(TEXT_INSET_PX)
    .pr(ROW_PADDING_PX)
    .child(sectionHeading({ text: `${SPACES_ICON} spaces & agents`, count }));
}

// A space's box around its rows, in the accent color while the space is
// shown, with its title over the top border.
function spaceBox(space, rows) {
  const t = theme();
  const { line } = cellMetrics();
  const halfLine = line / 2;
  const box = v_flex()
    .mt(halfLine)
    .pt(halfLine)
    .pb(ROW_PADDING_Y_PX)
    .border(BORDER_PX)
    .rounded(FRAME_RADIUS_PX)
    .border_color(space.active ? t.accent : t.dim)
    .children(rows);

  return div()
    .flex_none()
    .px(ROW_PADDING_PX)
    .pt(ROW_PADDING_PX)
    .child(v_flex()
      .relative()
      .child(box)
      .child(spaceTitle(space)));
}

// The space's name and tab count, on its box's top border. A click anywhere
// along the border shows the space, right-click opens its menu.
function spaceTitle(space) {
  const t = theme();
  const { line } = cellMetrics();
  const name = borderLabel(space.name)
    .font_bold()
    .text_color(t.foreground)
    // The selection shade, as the usual hover shade is see-through and would
    // let the border cross the name.
    .hover((style) => style.bg(t.selection).text_color(t.accent));
  const tabCount = borderLabel(String(space.tabs.length)).flex_none().text_color(t.dim);

  const id = `space-${space.id}`;
  const title = h_flex()
    .id(id)
    .absolute()
    .top(0)
    .left(LABEL_INSET_PX)
    .right(LABEL_INSET_PX)
    .h(line)
    .justify_between()
    .cursor_pointer()
    .on_mouse_down("right", (_e, cx) => {
      cx.stop_propagation();
      openContextMenu({ tab: "space", target: { id: space.id } });
    })
    .child(name)
    .child(tabCount);

  return onClick(title, { id, handler: () => run("space.select", { id: space.id }) });
}

// An agent: its avatar beside its name and state, then its detail.
function agentRow({ agent, space, mascots }) {
  const t = theme();
  const program = agent.program;
  const { name, detail } = agentLabel(agent, space);

  const column = avatarColumn()
    .when(hasAgentIcon(program), (el) => el.child(mascots.icon(agent)));
  const avatar = isMascot(program) ? column.justify_end() : column.justify_center();
  const heading = [
    div().flex_1().truncate().text_color(t.foreground).child(name),
    statusSymbol(agent.status),
  ];
  const id = `agent-${agent.address}`;
  const row = boxRow({ id, avatar, heading, detail });

  return onClick(highlightRow(row, agent.focused), {
    id,
    handler: () => run("agent.focus", { terminal: agent.address }),
  });
}

// What a space without agents runs, in one row: the program in its open tab
// over how many terminals the space has. None for a space of mod panes only.
function terminalRows(space, allPanes) {
  const terminals = space.tabs.flatMap((tab) => (
    allPanes.filter((pane) => pane.tab === tab.id && pane.terminal)
  ));
  const openTab = space.tabs.find((tab) => tab.active);
  const shown = terminals.find((pane) => pane.tab === openTab?.id) ?? terminals[0];
  if (!shown) return [];

  const program = shown.program;
  const icon = () => programIcon({ program, status: null, key: shown.pane, size: avatarHeight() });
  const id = `terminal-${shown.pane}`;
  const row = boxRow({
    id,
    avatar: avatarColumn().justify_center().when(Boolean(program.icon), (el) => el.child(icon())),
    heading: [div().flex_1().truncate().text_color(theme().muted).child(program.name)],
    detail: terminals.length === 1 ? "1 terminal" : `${terminals.length} terminals`,
  });

  return [
    onClick(highlightRow(row, false), {
      id,
      handler: () => run("space.select", { id: space.id }),
    }),
  ];
}

// A clickable row in a space's box: an avatar beside a heading line, given as
// its elements, and a detail line.
function boxRow({ id, avatar, heading, detail }) {
  const { line } = cellMetrics();
  const headingLine = h_flex()
    .h(line)
    .gap(ROW_PADDING_PX)
    .items_center()
    .children(heading);
  const text = v_flex()
    .flex_1()
    .min_w(0)
    .child(headingLine)
    .child(div().h(line).truncate().text_color(theme().muted).child(detail));

  return h_flex()
    .id(id)
    .px(ROW_PADDING_PX)
    .py(ROW_PADDING_Y_PX)
    .gap(ROW_PADDING_PX)
    .flex_none()
    .items_center()
    .cursor_pointer()
    .child(avatar)
    .child(text);
}

function avatarHeight() {
  return Math.round(cellMetrics().line * AVATAR_LINES);
}

// The column that holds any avatar.
function avatarColumn() {
  return div()
    .flex_none()
    .w(iconColumnWidth(avatarHeight()))
    .flex()
    .items_center();
}

// What tells an agent apart in its space: the name someone gave its pane or
// tab, over its title; without one, its title over its harness.
function agentLabel(agent, space) {
  const harness = agent.program.name;
  const title = dropSharedTicket({ title: stripTitle(agent.title), spaceName: space.name });
  const givenName = agent.pane_name ?? givenTabName(agent, space);

  if (givenName) return { name: givenName, detail: title || harness };
  if (title) return { name: title, detail: harness };
  return { name: harness, detail: "" };
}

// The name someone gave the agent's tab, or null.
function givenTabName(agent, space) {
  const tab = space.tabs.find(({ id }) => id === agent.tab);
  return tab?.named ? tab.name : null;
}
