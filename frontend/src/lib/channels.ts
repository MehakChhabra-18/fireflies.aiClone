export interface NotebookChannel {
  id: string;
  name: string;
  createdAt: string;
  private?: boolean;
}

const STORAGE_KEY = "fireflies-notebook-channels";

export function readChannels(): NotebookChannel[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is NotebookChannel =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as NotebookChannel).id === "string" &&
          typeof (item as NotebookChannel).name === "string",
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function addChannel(name: string, isPrivate = false): NotebookChannel | null {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 40);
  if (!clean) return null;
  const channels = readChannels();
  const channel: NotebookChannel = {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `channel-${Date.now()}`,
    name: clean,
    createdAt: new Date().toISOString(),
    private: isPrivate,
  };
  const next = [...channels, channel].sort((a, b) => a.name.localeCompare(b.name));
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return channel;
  }
  return channel;
}
