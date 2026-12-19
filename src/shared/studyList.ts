import { update } from "./storage";
import type { StudyItem } from "./types";

export const addItem = (item: Pick<StudyItem, "videoId" | "title" | "channel">) =>
  update("studyList", (list) =>
    list.some((i) => i.videoId === item.videoId)
      ? list
      : [...list, { ...item, addedAt: Date.now(), done: false }],
  );

export const removeItem = (videoId: string) =>
  update("studyList", (list) => list.filter((i) => i.videoId !== videoId));

export const setDone = (videoId: string, done: boolean) =>
  update("studyList", (list) =>
    list.map((i) => (i.videoId === videoId ? { ...i, done } : i)),
  );