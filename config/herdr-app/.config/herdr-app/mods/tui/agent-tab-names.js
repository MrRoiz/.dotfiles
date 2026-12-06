// Names a tab after the agent that starts in it ("Claude Code"), once per
// start: a name typed afterwards sticks until another agent starts there.
// Agents already running when the mod loads keep their tab's name.
import { agents, run } from "herdr";

export class AgentTabNamer {
  constructor() {
    this.running = null;
  }

  // Call on every render that reads live data; renames only on a change.
  update() {
    const all = agents();
    const addresses = new Set(all.map((agent) => agent.address));
    const isFirstLook = this.running === null;
    const previous = this.running;
    this.running = addresses;
    if (isFirstLook) return;

    const started = all.filter((agent) => !previous.has(agent.address));
    for (const agent of started) {
      run("tab.rename", { id: agent.tab, name: agent.program.name });
    }
  }
}
