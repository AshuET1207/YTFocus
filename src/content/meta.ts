const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Reads title/channel, waiting until the page really shows this video. */
export async function readMeta(videoId: string): Promise<{ title: string; channel: string }> {
  const deadline = Date.now() + 3000;
  const read = () => {
    const attr = document.querySelector("ytd-watch-flexy")?.getAttribute("video-id");
    const fresh = attr == null || attr === videoId;
    const title =
      document.querySelector("ytd-watch-metadata h1")?.textContent?.trim() ?? "";
    const channel =
      document.querySelector("ytd-watch-metadata #owner ytd-channel-name a")
        ?.textContent?.trim() ?? "";
    return { fresh, title, channel };
  };
  let m = read();
  while (!(m.fresh && m.title) && Date.now() < deadline) {
    await sleep(150);
    m = read();
  }
  const fallback = document.title.replace(/^\(\d+\)\s*/, "").replace(/ - YouTube$/, "");
  return { title: m.title || fallback || videoId, channel: m.channel };
}