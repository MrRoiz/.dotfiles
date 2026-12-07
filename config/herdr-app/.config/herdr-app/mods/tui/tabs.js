// The TUI tab bar: " 1 name " cells, the active one highlighted, each with
// its status symbol, ordered by dragging; a zoom block, the current prefix
// mode (prefix, resize, copy) and the prefix legend on the right. It is
// always shown, so it also names tabs after the agents that start in them.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, run, theme } from "herdr";
import { statusSymbol, statusColor, highlightRow, hintLine, ROW_PADDING_PX, BORDER_PX } from "./cells.js";
import { programIcon, hasAgentIcon } from "./icons/program-icon.js";
import { AgentTabNamer } from "./agent-tab-names.js";
import { keyLabel } from "./keys.js";
import { openContextMenu } from "./overlay.js";
import { prefixKey } from "./prefix/actions.js";
import { currentMode } from "./prefix/mode.js";
import { Reorder } from "./reorder.js";

const TAB_NAME_MAX_PX = 240;
const ZOOM_LABEL = "Zoom";
const ZOOM_SEPARATOR = " · ";
// Zoom's block color, apart from the modes' so both read when shown together.
const ZOOM_COLOR = "ansi5";
const DOUBLE_CLICK = 2;
const LEGEND_ACTION = "keys";
// The theme color each prefix mode is shown in; resize stands apart.
const MODE_COLORS = { prefix: "accent", resize: "ansi3", copy: "accent" };
// An indicator block is its color at this opacity, under text in the full
// color: it stands out without glaring.
const INDICATOR_TINT_ALPHA = 0.22;

export class TabBar {
  constructor() {
    this.reorder = new Reorder({
      axis: "x",
      move: ({ id, index }) => run("tab.move", { id, index }),
    });
    this.agentTabNamer = new AgentTabNamer();
  }

  render() {
    this.agentTabNamer.update();
    return tabBar(this.reorder);
  }
}

function tabBar(reorder) {
  const t = theme();
  const space = spaces().find((s) => s.active);
  const tabs = space?.tabs ?? [];
  const allPanes = panes();
  const activeTab = tabs.find((tab) => tab.active);
  const zoomedPane = allPanes.find((pane) => pane.tab === activeTab?.id && pane.zoomed);
  const prefix = prefixKey();
  const mode = currentMode();

  const cells = tabs.map((tab, index) => {
    const cell = tabCell({ tab, space, lead: leadPane(tab, allPanes) });
    return reorder.item(cell, { id: tab.id, index });
  });
  const tabRow = reorder.list(h_flex()
    .id("tui-tab-row")
    .flex_1()
    .min_w(0)
    .h_full()
    .items_center()
    .overflow_x_scrollbar()
    .children(cells));
  const zoomLabel = zoomedPane ? `${ZOOM_LABEL}${ZOOM_SEPARATOR}${paneName(zoomedPane)}` : "";
  const zoomBlock = indicatorBlock({ label: zoomLabel, color: t[ZOOM_COLOR] });
  const modeColor = t[MODE_COLORS[mode] ?? MODE_COLORS.prefix];
  const modeBlock = indicatorBlock({ label: mode ? capitalize(mode) : "", color: modeColor });
  const legend = div()
    .flex_none()
    .px(ROW_PADDING_PX)
    .child(hintLine([[`${keyLabel(prefix ?? "")} ?`, LEGEND_ACTION]]));

  return h_flex()
    .size_full()
    .items_center()
    .border_t(BORDER_PX)
    .border_color(t.border)
    .child(tabRow)
    .when(Boolean(zoomedPane), (el) => el.child(zoomBlock))
    .when(Boolean(mode), (el) => el.child(modeBlock))
    .when(Boolean(prefix), (el) => el.child(legend));
}

// A square block the bar's full height, tinted in its color, so a state
// (zoom, prefix mode) stands out without being a pill.
function indicatorBlock({ label, color }) {
  return div()
    .flex_none()
    .h_full()
    .flex()
    .items_center()
    .px(ROW_PADDING_PX * 2)
    .font_bold()
    .bg(withAlpha(color, INDICATOR_TINT_ALPHA))
    .text_color(color)
    .child(label);
}

// One tab: its number in its status's color, its agent's icon, its name and
// status. Click shows it, double-click renames it, right-click opens the tab
// menu.
function tabCell({ tab, space, lead }) {
  const t = theme();
  const color = tab.active ? t.foreground : t.muted;
  const numberColor = tab.status ? statusColor(tab.status) : color;
  const icon = () => programIcon({ program: lead.program, status: lead.status, key: lead.pane });

  const cell = h_flex()
    .id(`tab-${tab.id}`)
    .h_full()
    .px(ROW_PADDING_PX)
    .gap(ROW_PADDING_PX)
    .flex_none()
    .items_center()
    .text_color(color);

  return highlightRow(cell, tab.active)
    .on_click((e) => {
      const isDoubleClick = e.click_count === DOUBLE_CLICK;
      run(isDoubleClick ? "tab.rename" : "tab.select", { id: tab.id });
    })
    .on_mouse_down("right", (_e, cx) => {
      cx.stop_propagation();
      openContextMenu({ tab: "tab", target: { id: tab.id, space: space.id } });
    })
    .child(div().flex_none().font_bold().text_color(numberColor).child(String(tab.index)))
    .when(hasAgentIcon(lead?.program), (el) => el.child(icon()))
    .child(div().max_w(TAB_NAME_MAX_PX).truncate().child(tabName(tab, lead)))
    .when(tab.status !== null, (el) => el.child(statusSymbol(tab.status)));
}

// The pane a tab is about: its agent, else its first pane.
function leadPane(tab, allPanes) {
  const inTab = allPanes.filter((pane) => pane.tab === tab.id);
  return inTab.find((pane) => pane.program?.agent) ?? inTab[0];
}

// A name someone gave, else the program its lead pane runs.
function tabName(tab, lead) {
  if (tab.named) return tab.name;
  return lead?.program?.name ?? "";
}

// A name someone gave, else the program it runs (a mod pane's title is its mod).
function paneName(pane) {
  return pane.name ?? pane.program?.name ?? pane.title;
}

// "prefix" as "Prefix".
function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

// A "#rrggbb" theme color at `alpha` opacity, as "#rrggbbaa".
function withAlpha(color, alpha) {
  const isHexColor = /^#[0-9a-f]{6}$/i.test(color);
  if (!isHexColor) throw new Error(`tabs: cannot tint "${color}", not a #rrggbb color`);

  const alphaHex = Math.round(alpha * 255).toString(16).padStart(2, "0");
  return `${color}${alphaHex}`;
}
