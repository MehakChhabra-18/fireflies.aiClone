import {
  CalendarCheck,
  CalendarPlus,
  Download,
  Layers3,
  ListTodo,
  Settings,
} from "lucide-react";

import {
  DailyBriefIcon,
  FredBotsIcon,
  GmailIcon,
  SlackIcon,
} from "@/components/sidebar/BrandIcons";
import {
  RailBriefcaseIcon,
  RailCalendarPlusIcon,
  RailHomeIcon,
  RailRobotIcon,
  RailSparkleIcon,
  RailVideoIcon,
  RailWaveIcon,
} from "@/components/sidebar/RailIcons";
import type { NavItem, NavIcon } from "@/types/nav";

export const APP_NAME = "FireFlies AI Clone";

/**
 * Placeholder identity shown in the top bar until authentication ships.
 * Replace with the signed-in user when auth is added.
 */
export const CURRENT_USER = {
  name: "Mehak",
  email: "mehak@firefliesclone.app",
};

/** Product rail (the narrow icon column) - primary destinations. */
export const RAIL_NAV: NavItem[] = [
  { label: "Home", href: "/home", icon: RailHomeIcon, activeMatch: "/home" },
  {
    label: "Meetings",
    href: "/meetings",
    icon: RailVideoIcon,
    activeMatch: "/meetings",
  },
  { label: "Bots", href: "/bots", icon: RailRobotIcon, activeMatch: "/bots" },
  {
    label: "Scheduler",
    href: "/scheduler",
    icon: RailCalendarPlusIcon,
    activeMatch: "/scheduler",
  },
  { label: "AI Skills", href: "/ai-skills", icon: RailSparkleIcon, activeMatch: "/ai-skills" },
  { label: "Analytics", href: "/analytics", icon: RailWaveIcon, activeMatch: "/analytics" },
  { label: "Voice Agents", href: "/voice-agents", icon: RailBriefcaseIcon, activeMatch: "/voice-agents" },
];

/** Product rail - utility destinations pinned to the bottom. */
export const RAIL_BOTTOM_NAV: NavItem[] = [
  { label: "Downloads", href: "/downloads", icon: Download as NavIcon, activeMatch: "/downloads" },
  { label: "Notebook", href: "/notebook", icon: Layers3 as NavIcon, activeMatch: "/notebook" },
  { label: "Settings", href: "/settings", icon: Settings as NavIcon, activeMatch: "/settings" },
];

/** Workspace navigation in the wide second column. */
export const WORKSPACE_NAV: NavItem[] = [
  { label: "Daily Brief", href: "/daily-brief", icon: DailyBriefIcon, activeMatch: "/daily-brief" },
  {
    label: "Meeting Prep",
    href: "/meeting-prep",
    icon: CalendarCheck as NavIcon,
    activeMatch: "/meeting-prep",
  },
  {
    label: "Scheduler",
    href: "/scheduler",
    icon: CalendarPlus as NavIcon,
    activeMatch: "/scheduler",
  },
  { label: "Task Manager", href: "/tasks", icon: ListTodo as NavIcon, activeMatch: "/tasks" },
  {
    label: "Email Assistant",
    href: "/email-assistant",
    icon: GmailIcon,
    activeMatch: "/email-assistant",
  },
  {
    label: "Slack Assistant",
    href: "/slack-assistant",
    icon: SlackIcon,
    activeMatch: "/slack-assistant",
  },
  { label: "Fred Bots", href: "/bots", icon: FredBotsIcon, activeMatch: "/bots" },
];

export const CONNECTORS_NAV: NavItem = {
  label: "Connectors",
  href: "/integrations",
  icon: Layers3 as NavIcon,
  activeMatch: "/integrations",
};

export interface SuggestedPrompt {
  id: string;
  label: string;
  prompt: string;
}

/** Kept for compatibility with the older home components. */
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
