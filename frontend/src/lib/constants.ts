import {
  BarChart3,
  Home,
  ListChecks,
  NotebookPen,
  Puzzle,
  Settings,
  Sparkles,
  Video,
} from "lucide-react";

import type { NavItem } from "@/types/nav";

export const APP_NAME = "Fireflies.ai Clone";

/**
 * Placeholder identity shown in the top bar until authentication ships.
 * Replace with the signed-in user when auth is added.
 */
export const CURRENT_USER = {
  name: "Mehak",
  email: "mehak@firefliesclone.app",
};

/** Main navigation shown in the sidebar. */
export const PRIMARY_NAV: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Meetings", href: "/meetings", icon: Video },
  { label: "Notebook", href: "/notebook", icon: NotebookPen },
  { label: "AskFred", href: "/askfred", icon: Sparkles },
  { label: "Tasks", href: "/tasks", icon: ListChecks },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
];

/** Secondary navigation pinned to the bottom of the sidebar. */
export const SECONDARY_NAV: NavItem[] = [
  { label: "Integrations", href: "/integrations", icon: Puzzle },
  { label: "Settings", href: "/settings", icon: Settings },
];

export interface SuggestedPrompt {
  id: string;
  label: string;
  prompt: string;
}

/** Starter questions shown under the chat composer on Home. */
export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: "summarize",
    label: "Summarize",
    prompt: "Summarize my most recent meeting in five bullet points.",
  },
  {
    id: "decisions",
    label: "Decisions",
    prompt: "What decisions were made across my meetings this week?",
  },
  {
    id: "action-items",
    label: "Action items",
    prompt: "List the open action items assigned to me.",
  },
  {
    id: "overdue",
    label: "Overdue",
    prompt: "Which of my commitments are overdue?",
  },
];
