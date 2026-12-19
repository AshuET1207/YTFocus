import { get, subscribe, update } from "../shared/storage";

const CACHE_KEY = "ys-unlock-until";
const UNLOCK_MS = 60 * 60 * 1000;
const MIN_REASON = 3;
const MAX_LOG = 200;

function readCache(): number {
  try {
    const n = Number(localStorage.getItem(CACHE_KEY));
    // An unlock can never be more than one window ahead of now.
    return Number.isFinite(n) && n <= Date.now() + UNLOCK_MS ? n : 0;
  } catch {
    return 0;
  }
}

let unlockUntil = readCache();
let host: HTMLElement | null = null;
let timer: number | undefined;
let guard: number | undefined;
const mutedByUs = new WeakSet<HTMLMediaElement>();

const ui = {
  input: null as HTMLInputElement | null,
  button: null as HTMLButtonElement | null,
  note: null as HTMLElement | null,
};

/** Locked means the unlock time has passed. Fails closed (0 = locked). */
export const isGated = (): boolean => Date.now() >= unlockUntil;

/* ---------- media ---------- */

function silence(v: HTMLMediaElement): void {
  if (!v.paused) v.pause();
  if (!v.muted) {
    v.muted = true;
    mutedByUs.add(v);
  }
}

function silenceAll(): void {
  document.querySelectorAll<HTMLMediaElement>("video, audio").forEach(silence);
}

function restoreAll(): void {
  document.querySelectorAll<HTMLMediaElement>("video, audio").forEach((v) => {
    if (mutedByUs.has(v)) {
      v.muted = false;
      mutedByUs.delete(v);
    }
  });
}

/* ---------- overlay ---------- */

const CSS = `
  :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; display: block; }
  .wrap {
    position: absolute; inset: 0; background: #0f172a; color: #f8fafc;
    display: flex; align-items: center; justify-content: center;
    font: 16px/1.5 Roboto, Arial, sans-serif;
  }
  .card { width: min(520px, 90vw); }
  h1 { margin: 0 0 8px; font-size: 32px; }
  p { margin: 0 0 20px; opacity: .75; }
  input {
    width: 100%; box-sizing: border-box; font: inherit; color: inherit;
    background: #1e293b; border: 1px solid #475569; border-radius: 10px; padding: 12px 14px;
  }
  input:focus { outline: 2px solid #3b82f6; border-color: transparent; }
  button {
    margin-top: 12px; width: 100%; font: 600 16px Roboto, Arial, sans-serif; cursor: pointer;
    padding: 12px; border: 0; border-radius: 10px; background: #2563eb; color: #fff;
  }
  button:disabled { background: #334155; color: #94a3b8; cursor: not-allowed; }
  .note { min-height: 20px; margin-top: 10px; font-size: 13px; opacity: .7; }
`;

function buildHost(): HTMLElement {
  const el = document.createElement("div");
  el.id = "ys-gate";
  const root = el.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = CSS;

  const wrap = document.createElement("div");
  wrap.className = "wrap";
  const card = document.createElement("div");
  card.className = "card";

  const h1 = document.createElement("h1");
  h1.textContent = "Why are you here?";
  const p = document.createElement("p");
  p.textContent =
    "Say what you want to get done. YouTube unlocks for 60 minutes.";

  const input = document.createElement("input");
  input.type = "text";
  input.maxLength = 200;
  input.placeholder = "e.g. Watch lecture 4 on linear algebra";
  input.autocomplete = "off";

  const button = document.createElement("button");
  button.textContent = "Unlock for 60 minutes";
  button.disabled = true;

  const note = document.createElement("div");
  note.className = "note";

  input.addEventListener("input", () => {
    button.disabled = input.value.trim().length < MIN_REASON;
    note.textContent = "";
  });
  button.addEventListener("click", (e) => {
    if (e.isTrusted) void trySubmit(); // ignore events dispatched by page scripts
  });

  card.append(h1, p, input, button, note);
  wrap.append(card);
  root.append(style, wrap);
  Object.assign(ui, { input, button, note });
  return el;
}

async function trySubmit(): Promise<void> {
  const { input, button, note } = ui;
  if (!input || !button || !note) return;
  const reason = input.value.trim();
  if (reason.length < MIN_REASON) {
    note.textContent = `Type at least ${MIN_REASON} characters.`;
    return;
  }
  button.disabled = true;
  try {
    const until = Date.now() + UNLOCK_MS;
    await update("gate", (g) => ({
      unlockUntil: until,
      log: [...g.log, { at: Date.now(), reason }].slice(-MAX_LOG),
    }));
    setUnlock(until);
  } catch {
    note.textContent =
      "The extension was updated. Reload this page to continue.";
    button.disabled = false;
  }
}

function showGate(): void {
  const root = document.documentElement;
  root.setAttribute("data-ys-locked", "");
  if (!host) host = buildHost();
  const fresh = !host.isConnected;
  if (fresh) {
    if (ui.input) ui.input.value = "";
    if (ui.button) ui.button.disabled = true;
    root.append(host);
    ui.input?.focus();
  }
  silenceAll();
  // Guard: re-attach if YouTube removed us, and keep media quiet.
  if (guard === undefined) {
    guard = window.setInterval(() => {
      if (!isGated()) return;
      if (host && !host.isConnected) document.documentElement.append(host);
      silenceAll();
    }, 500);
  }
}

function hideGate(): void {
  document.documentElement.removeAttribute("data-ys-locked");
  host?.remove();
  if (guard !== undefined) {
    clearInterval(guard);
    guard = undefined;
  }
  restoreAll();
}

/* ---------- state ---------- */

function evaluate(): void {
  clearTimeout(timer);
  if (isGated()) {
    showGate();
  } else {
    hideGate();
    const delay = Math.min(unlockUntil - Date.now() + 50, 2 ** 31 - 1);
    timer = window.setTimeout(evaluate, delay);
  }
  document.documentElement.setAttribute("data-ys-ready", "");
}

function setUnlock(value: number): void {
  unlockUntil = value;
  try {
    localStorage.setItem(CACHE_KEY, String(value));
  } catch {}
  evaluate();
}

/** Stops YouTube's hotkeys from seeing keys typed in the gate. */
function onKey(e: KeyboardEvent): void {
  if (!host || !e.composedPath().includes(host)) return;
  e.stopPropagation(); // default action (typing) is unaffected
  if (e.type === "keydown" && e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    void trySubmit();
  }
}

export function initGate(): void {
  for (const type of ["keydown", "keyup", "keypress"] as const) {
    window.addEventListener(type, onKey, true);
  }
  // Anything that starts playing while locked (autoplay) is stopped at once.
  document.addEventListener(
    "play",
    (e) => {
      if (isGated() && e.target instanceof HTMLMediaElement) silence(e.target);
    },
    true,
  );
  // Background tabs may throttle timers; re-check when the tab returns.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") evaluate();
  });

  evaluate(); // synchronous, from the cache
  get("gate").then((g) => setUnlock(g.unlockUntil)); // authoritative
  subscribe("gate", (g) => setUnlock(g.unlockUntil)); // other tabs / popup
}
