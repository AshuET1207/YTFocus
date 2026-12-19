import { update } from "../shared/storage";
import { dayKey } from "../shared/time";

const MAX_GAP_S = 7; // ticks arrive every 5s; anything longer is a gap, not time
const KEEP_DAYS = 120;

let queue: Promise<unknown> = Promise.resolve();

/** Serialized so concurrent ticks can't race on read-modify-write. */
export function recordTick(): Promise<void> {
  const run = queue.then(doTick);
  queue = run.catch(() => {});
  return run;
}

async function doTick(): Promise<void> {
  const now = Date.now();
  const { lastTickAt } = await chrome.storage.session.get("lastTickAt");
  await chrome.storage.session.set({ lastTickAt: now });

  if (typeof lastTickAt !== "number") return; // first tick: nothing to credit
  const gapS = (now - lastTickAt) / 1000;
  if (gapS <= 0 || gapS > MAX_GAP_S) return;

  const key = dayKey();
  const cutoff = dayKey(new Date(now - KEEP_DAYS * 86_400_000));
  await update("usage", (usage) => {
    const next: Record<string, number> = {};
    for (const [day, secs] of Object.entries(usage)) {
      if (day >= cutoff) next[day] = secs; // ISO dates compare correctly as strings
    }
    next[key] = (next[key] ?? 0) + gapS;
    return next;
  });
}