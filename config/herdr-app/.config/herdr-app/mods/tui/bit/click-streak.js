// Counts your clicks on Bit in quick succession, to tell a click from pestering.
const PESTERING_CLICKS = 5;
// The longest pause between two clicks of one streak.
const MAX_PAUSE_MS = 500;

export class ClickStreak {
  constructor() {
    this.count = 0;
    this.lastClickAt = 0;
  }

  add() {
    const now = Date.now();
    const isQuick = now - this.lastClickAt <= MAX_PAUSE_MS;
    this.count = isQuick ? this.count + 1 : 1;
    this.lastClickAt = now;
  }

  isPestering() {
    return this.count >= PESTERING_CLICKS;
  }
}
