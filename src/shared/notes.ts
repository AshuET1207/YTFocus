import { update } from "./storage";
import type { Note } from "./types";

export const addNote = (n: Pick<Note, "videoId" | "videoTitle" | "t" | "text">) =>
  update("notes", (notes) => [
    ...notes,
    { ...n, id: crypto.randomUUID(), createdAt: Date.now() },
  ]);

export const deleteNote = (id: string) =>
  update("notes", (notes) => notes.filter((n) => n.id !== id));