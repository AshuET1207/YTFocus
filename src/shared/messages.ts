/** Every message the extension sends. Add new ones here (Stage 6 adds "tick"). */
export type Message = { type: "ping" } | { type: "tick" };

export interface ResponseMap {
  ping: { pong: true; at: number };
  tick: { ok: true };
}

type Of<T extends Message["type"]> = Extract<Message, { type: T }>;

export async function send<T extends Message["type"]>(
  msg: Of<T>,
): Promise<ResponseMap[T] | null> {
  try {
    return (await chrome.runtime.sendMessage(msg)) as ResponseMap[T];
  } catch {
    console.warn("[yt-study] send failed", msg);
    return null;
  }
}

/** Background-side. Handler may return a value or a promise. */
export function onMessage(
  handler: (msg: Message, sender: chrome.runtime.MessageSender) => unknown | Promise<unknown>,
): void {
  chrome.runtime.onMessage.addListener((msg: Message, sender, sendResponse) => {
    Promise.resolve(handler(msg, sender)).then(sendResponse);
    return true; // keep the channel open for the async response
  });
}