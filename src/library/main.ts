import { get, subscribe } from "../shared/storage";
import { removeItem, setDone } from "../shared/studyList";
import { buildUrl } from "../shared/youtube";
import type { StudyItem } from "../shared/types";
import { deleteNote } from "../shared/notes";
import { formatTime } from "../shared/time";
import type { Note } from "../shared/types";
import { buildBackup, importBackup, parseBackup } from "../shared/backup";
import { dayKey } from "../shared/time";

const listEl = document.getElementById("list")!;
const emptyEl = document.getElementById("empty")!;
const countEl = document.getElementById("count")!;
const notesEl = document.getElementById("notes")!;
const notesEmptyEl = document.getElementById("notes-empty")!;
const statusEl = document.getElementById("backup-status")!;
const fileInput = document.getElementById("import-file") as HTMLInputElement;

function row(item: StudyItem): HTMLLIElement {
  const li = document.createElement("li");
  li.className = item.done ? "done" : "";

  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = item.done;
  check.title = "Mark as done";
  check.addEventListener("change", () => setDone(item.videoId, check.checked));

  const main = document.createElement("div");
  main.className = "main";
  const a = document.createElement("a");
  a.className = "title";
  a.href = buildUrl(item.videoId);
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = item.title; // textContent, never innerHTML
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = `${item.channel || "Unknown channel"} · added ${new Date(item.addedAt).toLocaleDateString()}`;
  main.append(a, meta);

  const open = document.createElement("button");
  open.textContent = "Open";
  open.addEventListener("click", () =>
    window.open(buildUrl(item.videoId), "_blank", "noopener"),
  );

  const del = document.createElement("button");
  del.textContent = "Remove";
  del.title = "Removes from the list. Your notes are kept.";
  del.addEventListener("click", () => removeItem(item.videoId));

  li.append(check, main, open, del);
  return li;
}

function render(items: StudyItem[]) {
  // Unfinished first, newest first within each group.
  const sorted = [...items].sort(
    (a, b) => Number(a.done) - Number(b.done) || b.addedAt - a.addedAt,
  );
  listEl.replaceChildren(...sorted.map(row));
  emptyEl.hidden = items.length > 0;
  const left = items.filter((i) => !i.done).length;
  countEl.textContent = items.length ? `(${left} to go)` : "";
}

get("studyList").then(render);
subscribe("studyList", render);

function renderNotes(all: Note[]) {
  const groups = new Map<string, Note[]>();
  for (const n of all) {
    const g = groups.get(n.videoId) ?? [];
    g.push(n);
    groups.set(n.videoId, g);
  }
  // Most recently noted video first; notes within a video in video order.
  const ordered = [...groups.values()]
    .map((g) => g.sort((a, b) => a.t - b.t))
    .sort(
      (a, b) =>
        Math.max(...b.map((n) => n.createdAt)) -
        Math.max(...a.map((n) => n.createdAt)),
    );

  notesEl.replaceChildren(
    ...ordered.map((g) => {
      const first = g[0]!;
      const wrap = document.createElement("div");
      wrap.className = "group";
      const h = document.createElement("h3");
      const link = document.createElement("a");
      link.href = buildUrl(first.videoId);
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = first.videoTitle;
      h.append(link);
      wrap.append(h);
      for (const n of g) {
        const row = document.createElement("div");
        row.className = "note";
        const a = document.createElement("a");
        a.href = buildUrl(n.videoId, n.t); // …&t=754s
        a.target = "_blank";
        a.rel = "noopener";
        const time = document.createElement("span");
        time.className = "time";
        time.textContent = formatTime(n.t);
        a.append(time, document.createTextNode(n.text));
        const del = document.createElement("button");
        del.textContent = "Delete";
        del.addEventListener("click", () => deleteNote(n.id));
        row.append(a, del);
        wrap.append(row);
      }
      return wrap;
    }),
  );
  notesEmptyEl.hidden = all.length > 0;
}

get("notes").then(renderNotes);
subscribe("notes", renderNotes);

document.getElementById("export")!.addEventListener("click", async () => {
  const [list, notes] = await Promise.all([get("studyList"), get("notes")]);
  const blob = new Blob([JSON.stringify(buildBackup(list, notes), null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `yt-study-backup-${dayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  statusEl.textContent = `Exported ${list.length} videos and ${notes.length} notes.`;
});

document
  .getElementById("import")!
  .addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  fileInput.value = ""; // allow picking the same file again
  if (!file) return;
  try {
    const result = await importBackup(parseBackup(await file.text()));
    if (file.size > 5 * 1024 * 1024)
      throw new Error("That file is too large to be a backup.");
    statusEl.textContent = `Imported ${result.items} videos and ${result.notes} notes (duplicates skipped).`;
  } catch (e) {
    statusEl.textContent = e instanceof Error ? e.message : "Import failed.";
  }
});
