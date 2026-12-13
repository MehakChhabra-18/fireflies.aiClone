"use client";

import { useSyncExternalStore } from "react";

import { getBotsSnapshot, subscribeBots, type Bot } from "@/lib/bots";

const SERVER_SNAPSHOT: Bot[] = [];

export function useBots(): Bot[] {
  return useSyncExternalStore(subscribeBots, getBotsSnapshot, () => SERVER_SNAPSHOT);
}

export default useBots;
