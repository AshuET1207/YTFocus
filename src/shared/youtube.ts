/** Video ID from the current URL, or null if not on a video page. */
const ID_RE = /^[\w-]{11}$/; // YouTube IDs are always 11 chars

export function getVideoId(href: string = location.href): string | null {
  const u = new URL(href);
  const id =
    u.pathname === "/watch"
      ? u.searchParams.get("v")
      : (u.pathname.match(/^\/(?:live|embed)\/([\w-]{11})/)?.[1] ?? null);
  return id && ID_RE.test(id) ? id : null;
}



/** Canonical watch URL, optionally at a timestamp (seconds). */
export function buildUrl(videoId: string, t?: number): string {
  const base = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  return t && t > 0 ? `${base}&t=${Math.floor(t)}s` : base;
}

/** The main player's <video> element, if present. */
export function getVideo(): HTMLVideoElement | null {
  return document.querySelector<HTMLVideoElement>("video.html5-main-video");
}

export type PlayerState = "ok" | "none" | "ad" | "live";

/** Can a timestamp be read or set right now? */
export function playerState(): PlayerState {
  const v = getVideo();
  if (!v || Number.isNaN(v.duration)) return "none"; // missing or not loaded yet
  if (document.querySelector(".html5-video-player.ad-showing")) return "ad";
  if (v.duration === Infinity) return "live"; // live: currentTime isn't a stable position
  return "ok";
}