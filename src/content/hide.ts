import { get, subscribe } from "../shared/storage";
import { DEFAULTS, type Settings } from "../shared/types";
import { onNavigate } from "./nav";

const CACHE_KEY = "ys-settings-cache";

const ATTRS: Record<keyof Settings, string> = {
  hideShorts: "data-ys-no-shorts",
  hideRecs: "data-ys-no-recs",
  hideComments: "data-ys-no-comments",
};

/** Synchronous copy of settings, so the first paint is already correct. */
function readCache(): Settings {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return { ...DEFAULTS.settings, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULTS.settings };
}

let current: Settings = readCache();

function redirectShorts(): void {
  if (!current.hideShorts) return;
  const m = location.pathname.match(/^\/shorts\/([\w-]+)/);
  if (m) location.replace(`/watch?v=${m[1]}`);
}

function apply(s: Settings): void {
  current = s;
  const root = document.documentElement;
  for (const key of Object.keys(ATTRS) as (keyof Settings)[]) {
    root.toggleAttribute(ATTRS[key], s[key]);
  }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(s));
  } catch {}
  redirectShorts();
}

export function initHide(): void {
  apply(current); // sync, from cache
  get("settings").then(apply); // authoritative
  subscribe("settings", apply); // live updates from the popup
  onNavigate(redirectShorts); // was: document.addEventListener("yt-navigate-finish", ...)
}
