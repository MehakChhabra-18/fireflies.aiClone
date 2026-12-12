"use client";

import { CalendarDays, Check, ListChecks } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { useToast } from "@/components/common/Toast";
import {
  GmailIcon,
  NotionIcon,
  OutlookIcon,
  SlackIcon,
} from "@/components/sidebar/BrandIcons";
import { cn } from "@/lib/cn";

const STORAGE_KEY = "fireflies-integrations";

type IntegrationId = "slack" | "gmail" | "calendar" | "notion" | "outlook" | "tasks";

const APPS: {
  id: IntegrationId;
  name: string;
  description: string;
  icon: ReactNode;
}[] = [
  {
    id: "slack",
    name: "Slack",
    description: "Ask Fred in channels and recap threads.",
    icon: <SlackIcon className="h-8 w-8" />,
  },
  {
    id: "gmail",
    name: "Gmail",
    description: "Draft replies and triage your inbox.",
    icon: <GmailIcon className="h-8 w-8" />,
  },
  {
    id: "calendar",
    name: "Google Calendar",
    description: "Prepare for upcoming meetings automatically.",
    icon: (
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1a73e8]/15 text-[#8ab4f8]">
        <CalendarDays className="h-5 w-5" />
      </span>
    ),
  },
  {
    id: "notion",
    name: "Notion",
    description: "Search connected docs from AskFred.",
    icon: <NotionIcon className="h-8 w-8" />,
  },
  {
    id: "outlook",
    name: "Outlook",
    description: "Connect Microsoft mail for Email Assistant.",
    icon: <OutlookIcon className="h-8 w-8" />,
  },
  {
    id: "tasks",
    name: "Task apps",
    description: "Send tasks to Asana, Trello or your work app.",
    icon: (
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#f06a6a]/15 text-[#ff9b9b]">
        <ListChecks className="h-5 w-5" />
      </span>
    ),
  },
];

function readConnected(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function IntegrationsView() {
  const toast = useToast();
  const [connected, setConnected] = useState<Record<string, boolean>>({});
  const [highlight, setHighlight] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setConnected(readConnected());
      const params = new URLSearchParams(window.location.search);
      setHighlight(params.get("connect"));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const connectedCount = useMemo(
    () => Object.values(connected).filter(Boolean).length,
    [connected],
  );

  const toggle = (app: (typeof APPS)[number]) => {
    const next = { ...connected, [app.id]: !connected[app.id] };
    setConnected(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep the in-memory state for this session.
    }
    if (next[app.id]) toast.success(`${app.name} connected`, "This local demo saved the connection.");
    else toast.info(`${app.name} disconnected`, "You can reconnect at any time.");
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Integrations</h1>
        <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-faint">
          Connect the tools around your meetings. This local demo stores connection choices in the
          browser only; no external credentials are used.
        </p>
        <p className="mt-3 text-[12px] text-ink-dim">
          {connectedCount} of {APPS.length} connected
        </p>
      </header>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {APPS.map((app) => {
          const isConnected = Boolean(connected[app.id]);
          return (
            <li
              key={app.id}
              className={cn(
                "flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors",
                highlight === app.id && "border-accent/60 bg-accent-soft/30",
              )}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated">
                {app.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-[13.5px] font-semibold text-ink">{app.name}</h2>
                  {isConnected ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10.5px] font-medium text-success">
                      <Check className="h-2.5 w-2.5" aria-hidden />
                      Connected
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-faint">{app.description}</p>
                <button
                  type="button"
                  onClick={() => toggle(app)}
                  className={cn(
                    "mt-3 inline-flex h-8 items-center rounded-md px-2.5 text-[11.5px] font-medium transition-colors",
                    isConnected
                      ? "border border-line bg-elevated text-ink-dim hover:border-line-strong hover:text-ink"
                      : "bg-accent text-white hover:bg-accent-strong",
                  )}
                >
                  {isConnected ? "Disconnect" : "Connect"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default IntegrationsView;
