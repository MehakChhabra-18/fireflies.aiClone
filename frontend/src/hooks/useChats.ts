"use client";

import { useSyncExternalStore } from "react";

import { getChatsSnapshot, subscribeChats } from "@/lib/chatHistory";
import type { StoredChat } from "@/types/chat";

const SERVER_SNAPSHOT: StoredChat[] = [];

/** Subscribes the sidebar to the locally stored AskFred chat list. */
export function useChats(): StoredChat[] {
  return useSyncExternalStore(subscribeChats, getChatsSnapshot, () => SERVER_SNAPSHOT);
}

export default useChats;
