export interface Settings {
  hideShorts: boolean;
  hideRecs: boolean;
  hideComments: boolean;
}

export interface GateLogEntry {
  at: number;
  reason: string;
}

export interface GateState {
  unlockUntil: number; // epoch ms; 0 = locked
  log: GateLogEntry[];
}

export interface StudyItem {
  videoId: string;
  title: string;
  channel: string;
  addedAt: number;
  done: boolean;
}

export interface Note {
  id: string;
  videoId: string;
  videoTitle: string;
  t: number; // seconds
  text: string;
  createdAt: number;
}

/** Local date "YYYY-MM-DD" -> seconds watched */
export type DayUsage = Record<string, number>;

export interface StorageSchema {
  schemaVersion: number;
  settings: Settings;
  gate: GateState;
  studyList: StudyItem[];
  notes: Note[];
  usage: DayUsage;
}

export const SCHEMA_VERSION = 1;

export const DEFAULTS: StorageSchema = {
  schemaVersion: SCHEMA_VERSION,
  settings: { hideShorts: false, hideRecs: false, hideComments: false },
  gate: { unlockUntil: 0, log: [] },
  studyList: [],
  notes: [],
  usage: {},
};