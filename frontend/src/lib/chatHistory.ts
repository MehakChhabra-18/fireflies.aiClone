import type { AskFredMessage, StoredChat } from "@/types/chat";

const STORAGE_KEY = "fireflies-chats";
const CHANGE_EVENT = "fireflies:chats-changed";
const MAX_CHATS = 40;
const EMPTY_CHATS: StoredChat[] = [];

let cachedRaw: string | null | undefined;
let cachedChats: StoredChat[] = EMPTY_CHATS;

function isMessage(value: unknown): value is AskFredMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string"
  );
}

function isChat(value: unknown): value is StoredChat {
  if (!value || typeof value !== "object") return false;
  const chat = value as Record<string, unknown>;
  return (
    typeof chat.id === "string" &&
    typeof chat.title === "string" &&
    typeof chat.updatedAt === "string" &&
    Array.isArray(chat.messages) &&
    chat.messages.every(isMessage)
  );
}

function sortChats(chats: StoredChat[]): StoredChat[] {
  return [...chats].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

function parseChats(raw: string | null): StoredChat[] {
  if (!raw) return EMPTY_CHATS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_CHATS;
    return sortChats(
      parsed.filter(isChat).map((chat) => ({
        ...chat,
        pinned: Boolean(chat.pinned),
      })),
    );
  } catch {
    return EMPTY_CHATS;
  }
}

/**
 * Snapshot for `useSyncExternalStore`. The raw string is compared first so an
 * unchanged store keeps the same array reference and does not re-render.
 */
export function getChatsSnapshot(): StoredChat[] {
  if (typeof window === "undefined") return EMPTY_CHATS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY_CHATS;
  }
  if (raw === cachedRaw) return cachedChats;
  cachedRaw = raw;
  cachedChats = parseChats(raw);
  return cachedChats;
}

export function subscribeChats(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const listener = () => callback();
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function writeChats(chats: StoredChat[]): void {
  if (typeof window === "undefined") return;
  const trimmed = [...chats]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_CHATS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    return;
  }
  cachedRaw = undefined;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function listChats(): StoredChat[] {
  return getChatsSnapshot();
}

export function getChat(chatId: string): StoredChat | null {
  return getChatsSnapshot().find((chat) => chat.id === chatId) ?? null;
}

export function createChatId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function chatTitle(question: string): string {
  const clean = question.trim().replace(/\s+/g, " ");
  if (clean.length <= 80) return clean;
  return `${clean.slice(0, 77).trimEnd()}…`;
}

export function upsertChat(chat: StoredChat): void {
  const current = getChatsSnapshot();
  const existing = current.find((item) => item.id === chat.id);
  const next = existing
    ? current.map((item) => (item.id === chat.id ? chat : item))
    : [...current, chat];
  writeChats(next);
}

export function setChatPinned(chatId: string, pinned: boolean): void {
  const current = getChatsSnapshot();
  const next = current.map((chat) => (chat.id === chatId ? { ...chat, pinned } : chat));
  writeChats(next);
}

export function deleteChat(chatId: string): void {
  writeChats(getChatsSnapshot().filter((chat) => chat.id !== chatId));
}
