import { get, subscribe } from "../shared/storage";
import { addNote, deleteNote } from "../shared/notes";
import { formatTime } from "../shared/time";
import { buildUrl, getVideo, getVideoId, playerState } from "../shared/youtube";
import type { Note } from "../shared/types";
import { keepMounted } from "./dom";
import { readMeta } from "./meta";
import { onVideoChange } from "./nav";

// Survive re-mounts (YouTube re-rendering) and video changes within a session.
let collapsed = false;
let showAll = false;

const CSS = `
  :host { display: block; margin: 8px 0 12px; font: 14px/1.4 Roboto, Arial, sans-serif; color: inherit; }
  .box { border: 1px solid #8884; border-radius: 12px; padding: 10px 12px; }
  header { display: flex; align-items: center; gap: 8px; }
  header h3 { margin: 0; font-size: 14px; flex: 1; }
  .small { font-size: 12px; opacity: .8; display: flex; align-items: center; gap: 4px; cursor: pointer; }
  button { font: inherit; cursor: pointer; color: inherit; border: 1px solid #8884; background: #8882; border-radius: 8px; padding: 5px 10px; }
  button:hover { background: #8884; }
  .body[hidden] { display: none; }
  .add { display: flex; gap: 6px; margin: 10px 0 4px; }
  input[type=text] { flex: 1; min-width: 0; font: inherit; color: inherit; background: transparent; border: 1px solid #8886; border-radius: 8px; padding: 6px 10px; }
  .stamp { font-size: 12px; opacity: .7; min-height: 16px; margin-bottom: 6px; }
  ul { list-style: none; margin: 0; padding: 0; max-height: 260px; overflow-y: auto; }
  li { display: flex; align-items: flex-start; gap: 6px; padding: 4px 0; }
  .jump { flex: 1; text-align: left; border: 0; background: transparent; padding: 4px 6px; border-radius: 6px; display: block; }
  .jump:hover { background: #8883; }
  .time { color: #3b82f6; font-weight: 600; margin-right: 6px; font-variant-numeric: tabular-nums; }
  .from { display: block; font-size: 11px; opacity: .6; }
  .del { border: 0; background: transparent; opacity: .5; padding: 4px 8px; }
  .del:hover { opacity: 1; background: #8883; }
  .empty { opacity: .6; font-size: 13px; padding: 4px 0; }
`;

function seekTo(n: Note): void {
  if (n.videoId !== getVideoId()) {
    location.href = buildUrl(n.videoId, n.t); // full load; YouTube honors &t=
    return;
  }
  const started = Date.now();
  const attempt = () => {
    const st = playerState();
    if (st === "ok") {
      getVideo()!.currentTime = n.t;
    } else if (st !== "live" && Date.now() - started < 60_000) {
      setTimeout(attempt, 500); // ad playing or player still loading
    }
  };
  attempt();
}

export function initNotesPanel(): void {
  onVideoChange((videoId) => {
    if (!videoId) return;

    let notes: Note[] = [];
    let pendingT: number | null = null;
    let listEl: HTMLUListElement | null = null;
    let countEl: HTMLElement | null = null;
    let pollId: number | undefined;

    const renderList = () => {
      if (!listEl || !countEl) return;
      const mine = notes.filter((n) => n.videoId === videoId);
      countEl.textContent = `Notes (${mine.length})`;
      const shown = (showAll ? notes : mine).sort(
        (a, b) =>
          Number(b.videoId === videoId) - Number(a.videoId === videoId) ||
          a.videoId.localeCompare(b.videoId) ||
          a.t - b.t,
      );
      if (shown.length === 0) {
        const li = document.createElement("li");
        li.className = "empty";
        li.textContent =
          "No notes yet. Start typing to stamp the current time.";
        listEl.replaceChildren(li);
        return;
      }
      listEl.replaceChildren(
        ...shown.map((n) => {
          const li = document.createElement("li");
          const jump = document.createElement("button");
          jump.className = "jump";
          jump.title =
            n.videoId === videoId
              ? "Jump to this moment"
              : "Open that video at this moment";
          const time = document.createElement("span");
          time.className = "time";
          time.textContent = formatTime(n.t);
          jump.append(time, document.createTextNode(n.text)); // text nodes only, no innerHTML
          if (n.videoId !== videoId) {
            const from = document.createElement("span");
            from.className = "from";
            from.textContent = n.videoTitle;
            jump.append(from);
          }
          jump.addEventListener("click", () => seekTo(n));
          const del = document.createElement("button");
          del.className = "del";
          del.textContent = "✕";
          del.title = "Delete note";
          del.addEventListener("click", () => deleteNote(n.id));
          li.append(jump, del);
          return li;
        }),
      );
    };

    const setNotes = (all: Note[]) => {
      notes = [...all];
      renderList();
    };
    get("notes").then(setNotes);
    const unsub = subscribe("notes", setNotes);

    const unmount = keepMounted({
      id: "ys-notes-panel",
      position: "append",
      parent: () => document.querySelector("ytd-watch-metadata"),
      build: () => {
        const host = document.createElement("div");
        const root = host.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = CSS;

        const box = document.createElement("div");
        box.className = "box";

        const header = document.createElement("header");
        const title = document.createElement("h3");
        countEl = title;
        const allLabel = document.createElement("label");
        allLabel.className = "small";
        const allBox = document.createElement("input");
        allBox.type = "checkbox";
        allBox.checked = showAll;
        allBox.addEventListener("change", () => {
          showAll = allBox.checked;
          renderList();
        });
        allLabel.append(allBox, "All videos");
        const toggle = document.createElement("button");
        header.append(title, allLabel, toggle);

        const body = document.createElement("div");
        body.className = "body";
        const applyCollapsed = () => {
          body.hidden = collapsed;
          toggle.textContent = collapsed ? "Show" : "Hide";
        };
        toggle.addEventListener("click", () => {
          collapsed = !collapsed;
          applyCollapsed();
        });

        const add = document.createElement("div");
        add.className = "add";
        const input = document.createElement("input");
        input.type = "text";
        input.maxLength = 500;
        input.placeholder = "Type a note at the current time…";
        const addBtn = document.createElement("button");
        addBtn.textContent = "Add";
        add.append(input, addBtn);

        const stamp = document.createElement("div");
        stamp.className = "stamp";

        // --- keyboard isolation: YouTube must never see these keys ---
        for (const type of ["keydown", "keyup", "keypress"] as const) {
          input.addEventListener(type, (e) => e.stopPropagation());
        }

        const REASON: Record<string, string> = {
          none: "Waiting for the player…",
          ad: "Notes are paused during ads.",
          live: "Notes aren’t available on live streams.",
        };
        let busy = false;

        /** Single place that decides what is enabled and what the hint says. */
        const syncState = () => {
          const st = playerState();
          const ok = st === "ok";
          input.disabled = !ok;
          addBtn.disabled = !ok || busy;
          if (!ok) stamp.textContent = REASON[st] ?? "";
          else if (pendingT !== null)
            stamp.textContent = `Will be saved at ${formatTime(pendingT)}`;
          else stamp.textContent = "";
        };
        clearInterval(pollId); // build() can run again after YouTube re-renders
        pollId = window.setInterval(syncState, 500);

        // --- capture the time at the START of typing ---
        input.addEventListener("input", () => {
          if (!input.value) pendingT = null;
          else if (pendingT === null) {
            const v = getVideo();
            if (v && playerState() === "ok")
              pendingT = Math.floor(v.currentTime);
          }
          syncState();
        });

        const submit = async () => {
          const text = input.value.trim();
          if (!text || busy || playerState() !== "ok") return;
          busy = true;
          syncState();
          try {
            const t = pendingT ?? Math.floor(getVideo()!.currentTime);
            const meta = await readMeta(videoId);
            await addNote({ videoId, videoTitle: meta.title, t, text });
            input.value = "";
            pendingT = null;
          } finally {
            busy = false;
            syncState();
          }
        };
        addBtn.addEventListener("click", submit);
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            submit();
          } else if (e.key === "Escape") {
            input.blur();
          }
        });

        const ul = document.createElement("ul");
        listEl = ul;

        body.append(add, stamp, ul);
        box.append(header, body);
        root.append(style, box);
        applyCollapsed();
        renderList();
        return host;
      },
    });

    return () => {
      clearInterval(pollId);
      unsub();
      unmount();
      listEl = null;
      countEl = null;
    };
  });
}
