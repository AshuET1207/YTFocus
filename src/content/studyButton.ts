import { get, subscribe } from "../shared/storage";
import { addItem, removeItem } from "../shared/studyList";
import type { StudyItem } from "../shared/types";
import { keepMounted } from "./dom";
import { onVideoChange } from "./nav";
import { readMeta } from "./meta";

const CSS = `
  :host { display: block; margin: 0 0 8px; }
  button {
    font: 500 14px/1 Roboto, Arial, sans-serif; cursor: pointer;
    padding: 9px 14px; border-radius: 18px; border: 1px solid #8884;
    background: #8882; color: inherit;
  }
  button:hover { background: #8884; }
  button[data-saved="true"] { background: #2563eb; border-color: #2563eb; color: #fff; }
  button:disabled { opacity: .6; cursor: progress; }
`;

export function initStudyButton(): void {
  onVideoChange((videoId) => {
    if (!videoId) return;

    let saved = false;
    let btn: HTMLButtonElement | null = null;
    let busy = false;

    const paint = () => {
      if (!btn) return;
      btn.dataset.saved = String(saved);
      btn.textContent = saved
        ? "✓ In study list (click to remove)"
        : "+ Add to study list";
      btn.disabled = busy;
    };
    const setSaved = (list: StudyItem[]) => {
      saved = list.some((i) => i.videoId === videoId);
      paint();
    };

    get("studyList").then(setSaved);
    const unsub = subscribe("studyList", setSaved);

    const unmount = keepMounted({
      id: "ys-study-button",
      parent: () => document.querySelector("ytd-watch-metadata"),
      build: () => {
        const host = document.createElement("div");
        const root = host.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = CSS;
        btn = document.createElement("button");
        btn.addEventListener("click", async () => {
          if (busy) return;
          busy = true;
          paint();
          try {
            if (saved) await removeItem(videoId);
            else await addItem({ videoId, ...(await readMeta(videoId)) });
          } finally {
            busy = false;
            paint();
          }
        });
        root.append(style, btn);
        paint();
        return host;
      },
    });

    return () => {
      unsub();
      unmount();
    };
  });
}
