import { parseBrief, type Brief } from "./options.ts";

const KEY = "gencopy-drafts";
export const MAX_RECENT = 8;

/** A finished draft, saved in this browser only. */
export type Saved = { id: string; time: number; brief: Brief; text: string };

/** Reads saved drafts and skips anything damaged. */
export function parseRecent(json: string | null): Saved[] {
  let data: unknown;
  try {
    data = JSON.parse(json ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data
    .flatMap((item): Saved[] => {
      const parsed = parseBrief(item?.brief);
      if ("error" in parsed || typeof item.id !== "string" || typeof item.text !== "string" || !item.text || !Number.isFinite(item.time)) return [];
      return [{ id: item.id, time: item.time, brief: parsed.brief, text: item.text }];
    })
    .slice(0, MAX_RECENT);
}

export function loadRecent(): Saved[] {
  try {
    return parseRecent(localStorage.getItem(KEY));
  } catch {
    return []; // Storage is blocked
  }
}

export function saveRecent(drafts: Saved[]) {
  try {
    if (drafts.length) localStorage.setItem(KEY, JSON.stringify(drafts));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is full or blocked. The list still works until the page closes
  }
}
