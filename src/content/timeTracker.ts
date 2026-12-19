import { send } from "../shared/messages";

const INTERVAL_MS = 5000;

/**
 * Sends a tick every 5s while this tab is visible, focused and not gated.
 * The worker decides how much time each tick is worth.
 */
export function initTimeTracker(isGated: () => boolean = () => false): void {
  const id = window.setInterval(() => {
    // Extension was reloaded: this orphaned script should stop.
    if (!chrome.runtime?.id) {
      clearInterval(id);
      return;
    }
    if (document.visibilityState !== "visible" || !document.hasFocus()) return;
    if (isGated()) return;
    void send({ type: "tick" });
  }, INTERVAL_MS);
}
