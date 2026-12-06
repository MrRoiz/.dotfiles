// Hands each notification (Herdr's own, such as an agent that finished or
// needs you, and every notify()) to the desktop's notification daemon instead
// of drawing a toast in the window. The tui layout picks this mod with
// `"toast": "system-toast"`. Clicking the notification runs its action, e.g.
// going to the agent, as the shipped toast does.
import { View, div } from "gpui-kit";
import { props, exec, closeOverlay, checking } from "herdr";

const APP_NAME = "Herdr";
// The icon of the app's desktop entry.
const APP_ICON = "herdr-app";
const URGENCY_BY_LEVEL = { error: "critical" };
const DEFAULT_URGENCY = "normal";

// A notification with an action waits for the click, which can come after
// exec's timeout and after this overlay is gone, so setsid detaches the wait.
// On a click it runs the action through the CLI. Arguments: the command, its
// JSON arguments, then notify-send's.
const SEND_AND_RUN_ON_CLICK = `
command=$1 arguments=$2
shift 2
choice=$(notify-send --action=open=Open "$@")
if [ "$choice" = open ]; then
  exec herdr-app do "$command" "$arguments"
fi
`;

export default class SystemToast extends View {
  init() {
    // `herdr-app check` runs init for real, with no notification to send.
    if (checking()) return;

    const notification = props();
    closeOverlay(notification.overlay);
    sendToDesktop(notification);
  }

  render() {
    return div();
  }
}

async function sendToDesktop(notification) {
  const notifyArgs = notifySendArgs(notification);
  const action = notification.action;

  const result = action?.name
    ? await exec("setsid", [
        "--fork",
        "sh",
        "-c",
        SEND_AND_RUN_ON_CLICK,
        "sh",
        action.name,
        JSON.stringify(action.args ?? {}),
        ...notifyArgs,
      ])
    : await exec("notify-send", notifyArgs);

  if (result.code !== 0) {
    throw new Error(`system-toast: cannot send "${notification.title}": ${result.stderr}`);
  }
}

function notifySendArgs(notification) {
  const urgency = URGENCY_BY_LEVEL[notification.level] ?? DEFAULT_URGENCY;
  const args = [
    `--app-name=${APP_NAME}`,
    `--icon=${APP_ICON}`,
    `--urgency=${urgency}`,
  ];
  if (notification.timeout) args.push(`--expire-time=${notification.timeout}`);

  args.push("--", notification.title ?? "", notification.body ?? "");
  return args;
}
