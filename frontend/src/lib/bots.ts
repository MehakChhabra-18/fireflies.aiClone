export interface Bot {
  id: string;
  name: string;
  color: string;
  background: string;
  outfit: string;
  createdAt: string;
}

const STORAGE_KEY = "meetly-bots";
const CHANGE_EVENT = "meetly:bots-changed";
const EMPTY_BOTS: Bot[] = [];

let cachedRaw: string | null | undefined;
let cachedBots: Bot[] = EMPTY_BOTS;

function isBot(value: unknown): value is Bot {
  if (!value || typeof value !== "object") return false;
  const bot = value as Record<string, unknown>;
  return (
    typeof bot.id === "string" &&
    typeof bot.name === "string" &&
    typeof bot.color === "string" &&
    typeof bot.background === "string" &&
    typeof bot.outfit === "string" &&
    typeof bot.createdAt === "string"
  );
}

function parseBots(raw: string | null): Bot[] {
  if (!raw) return EMPTY_BOTS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_BOTS;
    return parsed.filter(isBot).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return EMPTY_BOTS;
  }
}

export function getBotsSnapshot(): Bot[] {
  if (typeof window === "undefined") return EMPTY_BOTS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY_BOTS;
  }
  if (raw === cachedRaw) return cachedBots;
  cachedRaw = raw;
  cachedBots = parseBots(raw);
  return cachedBots;
}

export function subscribeBots(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = () => callback();
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function writeBots(bots: Bot[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bots));
  } catch {
    return;
  }
  cachedRaw = undefined;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function addBot(input: Omit<Bot, "id" | "createdAt">): Bot {
  const bot: Bot = {
    ...input,
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `bot-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  writeBots([bot, ...getBotsSnapshot()]);
  return bot;
}

export function deleteBot(botId: string): void {
  writeBots(getBotsSnapshot().filter((bot) => bot.id !== botId));
}
