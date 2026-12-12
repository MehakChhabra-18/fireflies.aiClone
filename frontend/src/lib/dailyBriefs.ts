const STORAGE_KEY = "fireflies-daily-briefs";

interface BriefMap {
  [dateKey: string]: string;
}

/** Local calendar date key (YYYY-MM-DD), not UTC. */
export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function readDailyBrief(dateKey: string): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return "";
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return "";
    const value = (parsed as BriefMap)[dateKey];
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}

export function writeDailyBrief(dateKey: string, content: string): void {
  if (typeof window === "undefined") return;
  let briefs: BriefMap = {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") briefs = parsed as BriefMap;
  } catch {
    briefs = {};
  }
  const next = { ...briefs };
  if (content.trim()) next[dateKey] = content;
  else delete next[dateKey];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The component still keeps the value for this session.
  }
}
