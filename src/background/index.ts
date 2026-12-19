import { migrate } from "../shared/storage";
import { onMessage } from "../shared/messages";
import { recordTick } from "./usage";

// Runs every time the worker wakes; it's cheap and idempotent.
migrate().catch((e) => console.error("[yt-study] migrate failed", e));

chrome.runtime.onInstalled.addListener(() => {
  console.log("[yt-study] installed/updated");
});

onMessage(async (msg) => {
  switch (msg.type) {
    case "ping":
      return { pong: true as const, at: Date.now() };
    case "tick":
      await recordTick();
      return { ok: true as const };
  }
});