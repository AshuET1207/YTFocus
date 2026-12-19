import { getVideoId } from "../shared/youtube";

type Cleanup = void | (() => void);
type VideoCb = (videoId: string | null) => Cleanup;

interface VideoSub {
  cb: VideoCb;
  cleanup?: () => void;
}

const navSubs = new Set<() => void>();
const videoSubs = new Set<VideoSub>();
let lastId: string | null | undefined; // undefined = not evaluated yet
let started = false;

const safe = (fn: () => void) => {
  try {
    fn();
  } catch (e) {
    console.error("[yt-study] nav handler failed", e);
  }
};

function runSub(sub: VideoSub): void {
  if (sub.cleanup) safe(sub.cleanup);
  sub.cleanup = undefined;
  safe(() => {
    const result = sub.cb(lastId ?? null);
    if (typeof result === "function") sub.cleanup = result;
  });
}

function handleNav(): void {
  navSubs.forEach(safe);
  const id = getVideoId();
  if (id === lastId) return; // same video (e.g. only &t= changed)
  lastId = id;
  videoSubs.forEach(runSub);
}

/** Fires on every YouTube navigation (and once at startup). */
export function onNavigate(cb: () => void): () => void {
  navSubs.add(cb);
  return () => navSubs.delete(cb);
}

/**
 * Fires when the current video ID changes (null = not on a video page).
 * If cb returns a function, it is called before the next change.
 * Subscribing late still gets the current state immediately.
 */
export function onVideoChange(cb: VideoCb): () => void {
  const sub: VideoSub = { cb };
  videoSubs.add(sub);
  if (lastId !== undefined) runSub(sub);
  return () => {
    videoSubs.delete(sub);
    if (sub.cleanup) safe(sub.cleanup);
  };
}

export function initNav(): void {
  if (started) return;
  started = true;
  document.addEventListener("yt-navigate-finish", handleNav);
  // Initial page load: wait until the DOM exists so mounting can succeed.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", handleNav, { once: true });
  } else {
    handleNav();
  }
}

/** Stops listening and runs every cleanup. Used when the extension is orphaned. */
export function shutdownNav(): void {
  document.removeEventListener("yt-navigate-finish", handleNav);
  document.removeEventListener("DOMContentLoaded", handleNav);
  videoSubs.forEach((s) => {
    if (s.cleanup) safe(s.cleanup);
    s.cleanup = undefined;
  });
  videoSubs.clear();
  navSubs.clear();
}