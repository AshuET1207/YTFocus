import { update } from "./storage";
import type { Note, StudyItem } from "./types";

export interface Backup {
  app: "yt-study";
  version: 1;
  exportedAt: number;
  studyList: StudyItem[];
  notes: Note[];
}

export const buildBackup = (studyList: StudyItem[], notes: Note[]): Backup => ({
  app: "yt-study",
  version: 1,
  exportedAt: Date.now(),
  studyList,
  notes,
});

const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const validId = (v: unknown): v is string =>
  isStr(v) && /^[\w-]{6,20}$/.test(v);
const rec = (v: unknown): Record<string, unknown> | null =>
  typeof v === "object" && v !== null ? (v as Record<string, unknown>) : null;

function cleanItem(x: unknown): StudyItem | null {
  const o = rec(x);
  if (!o || !validId(o.videoId)) return null;
  return {
    videoId: o.videoId,
    title: isStr(o.title) ? o.title.slice(0, 300) : o.videoId,
    channel: isStr(o.channel) ? o.channel.slice(0, 200) : "",
    addedAt: isNum(o.addedAt) ? o.addedAt : Date.now(),
    done: o.done === true,
  };
}

function cleanNote(x: unknown): Note | null {
  const o = rec(x);
  if (!o || !validId(o.videoId) || !isNum(o.t) || o.t < 0) return null;
  if (!isStr(o.text) || !o.text.trim()) return null;
  return {
    id: isStr(o.id) && o.id ? o.id : crypto.randomUUID(),
    videoId: o.videoId,
    videoTitle: isStr(o.videoTitle) ? o.videoTitle.slice(0, 300) : o.videoId,
    t: Math.floor(o.t),
    text: o.text.slice(0, 500),
    createdAt: isNum(o.createdAt) ? o.createdAt : Date.now(),
  };
}

/** Throws an Error with a readable message if the file isn't a valid backup. */
export function parseBackup(text: string): {
  studyList: StudyItem[];
  notes: Note[];
} {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("That file isn’t valid JSON.");
  }
  const o = rec(json);
  if (!o || o.app !== "yt-study")
    throw new Error("That isn’t a Study Mode backup file.");
  if (o.version !== 1)
    throw new Error("This backup is from a newer version of the extension.");
  const studyList = (Array.isArray(o.studyList) ? o.studyList : [])
    .map(cleanItem)
    .filter((i): i is StudyItem => i !== null);
  const notes = (Array.isArray(o.notes) ? o.notes : [])
    .map(cleanNote)
    .filter((n): n is Note => n !== null);
  return {
    studyList: studyList.slice(0, 5_000),
    notes: notes.slice(0, 20_000),
  };
}

/** Merges into existing data. Existing entries win; duplicates are skipped. */
export async function importBackup(data: {
  studyList: StudyItem[];
  notes: Note[];
}) {
  let items = 0;
  let notes = 0;
  await update("studyList", (list) => {
    const have = new Set(list.map((i) => i.videoId));
    const add = data.studyList.filter(
      (i) => !have.has(i.videoId) && have.add(i.videoId),
    );
    items = add.length;
    return [...list, ...add];
  });
  await update("notes", (list) => {
    const key = (n: Note) => `${n.videoId}|${n.t}|${n.text}`;
    const ids = new Set(list.map((n) => n.id));
    const keys = new Set(list.map(key));
    const add = data.notes.filter((n) => {
      if (ids.has(n.id) || keys.has(key(n))) return false;
      ids.add(n.id);
      keys.add(key(n));
      return true;
    });
    notes = add.length;
    return [...list, ...add];
  });
  return { items, notes };
}
