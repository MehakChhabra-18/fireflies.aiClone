"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowUp,
  CalendarCheck2,
  CalendarPlus,
  CircleHelp,
  FileText,
  Layers3,
  ListTodo,
  Mic,
  Plus,
  Upload,
  Video,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Dropdown } from "@/components/common/Dropdown";
import { useToast } from "@/components/common/Toast";
import { GetStartedModal, type GetStartedStep } from "@/components/home/GetStartedModal";
import { HomeHelpModal } from "@/components/home/HomeHelpModal";
import { HomeRecentMeetings } from "@/components/home/HomeRecentMeetings";
import { RecapBanner } from "@/components/home/RecapBanner";
import { DailyBriefIcon } from "@/components/sidebar/BrandIcons";
import { useChats } from "@/hooks/useChats";
import { useRecentMeetings } from "@/hooks/useRecentMeetings";
import { readChannels } from "@/lib/channels";
import { cn } from "@/lib/cn";
import {
  DAILY_BRIEF_EVENT,
  localDateKey,
  readDailyBrief,
} from "@/lib/dailyBriefs";

interface ActionCardProps {
  icon: LucideIcon | typeof DailyBriefIcon;
  title: string;
  subtitle: string;
  tone: "violet" | "amber" | "teal" | "purple";
  onClick: () => void;
}

const CARD_TONES = {
  violet: "bg-[linear-gradient(145deg,#7c3aed,#4c1d95)] text-white",
  amber: "bg-[linear-gradient(145deg,#b7793b,#5b341d)] text-amber-100",
  teal: "bg-[linear-gradient(145deg,#2dd4bf,#0f766e)] text-emerald-50",
  purple: "bg-[linear-gradient(145deg,#a855f7,#4c1d95)] text-white",
} as const;

function ActionCard({ icon: Icon, title, subtitle, tone, onClick }: ActionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-[134px] w-full flex-col items-start rounded-[12px] border border-[#2a2a2a] bg-[#181818] px-[18px] py-[18px] text-left transition-colors duration-150 hover:border-[#3a3a3a] hover:bg-[#1d1d1d]"
    >
      <span
        className={cn(
          "flex h-[34px] w-[34px] items-center justify-center rounded-[8px]",
          CARD_TONES[tone],
        )}
      >
        <Icon className="h-[18px] w-[18px]" aria-hidden />
      </span>
      <span className="mt-4 block truncate text-[15.5px] font-semibold leading-none text-ink">
        {title}
      </span>
      <span className="mt-1.5 block truncate text-[13px] leading-none text-ink-faint">
        {subtitle}
      </span>
    </button>
  );
}

function ProgressRing({ completed, total }: { completed: number; total: number }) {
  const radius = 7.5;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? Math.min(1, completed / total) : 0;

  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 -rotate-90" aria-hidden>
      <circle cx="10" cy="10" r={radius} fill="none" stroke="#33333a" strokeWidth="2.5" />
      <circle
        cx="10"
        cy="10"
        r={radius}
        fill="none"
        stroke="#8b5cf6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
      />
    </svg>
  );
}

/** Reads the local integration demo state for onboarding progress. */
function readIntegrationCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem("fireflies-integrations");
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object"
      ? Object.values(parsed as Record<string, unknown>).filter(Boolean).length
      : 0;
  } catch {
    return 0;
  }
}

/** Fireflies-style Home: recap banner, AskFred composer, quick actions and real recent meetings. */
export function HomeView() {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [getStartedOpen, setGetStartedOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [channelsCount, setChannelsCount] = useState(0);
  const [integrationCount, setIntegrationCount] = useState(0);
  const [dailyBrief, setDailyBrief] = useState("");

  const recent = useRecentMeetings(4);
  const chats = useChats();

  const focusComposer = () => {
    document.getElementById("home-composer")?.focus();
  };

  useEffect(() => {
    const refresh = () => {
      setChannelsCount(readChannels().length);
      setIntegrationCount(readIntegrationCount());
      setDailyBrief(readDailyBrief(localDateKey()));
    };
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === "fireflies-notebook-channels" ||
        event.key === "fireflies-integrations" ||
        event.key === "fireflies-daily-briefs"
      ) {
        refresh();
      }
    };
    const onBrief = () => refresh();
    window.addEventListener("storage", onStorage);
    window.addEventListener(DAILY_BRIEF_EVENT, onBrief);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(DAILY_BRIEF_EVENT, onBrief);
    };
  }, []);

  const submit = () => {
    const question = value.trim();
    if (!question || submitting) return;
    setSubmitting(true);
    router.push(`/chat?q=${encodeURIComponent(question)}`);
  };

  const recentSubtitle =
    recent.status === "loading"
      ? "Loading…"
      : recent.status === "error"
        ? "Unavailable"
        : recent.total > 0
          ? `${recent.total} meeting${recent.total === 1 ? "" : "s"}`
          : "No meetings yet";

  const steps: GetStartedStep[] = [
    {
      id: "meeting",
      title: "Create or import a meeting",
      description: "Add a meeting or import a transcript to start your library.",
      done: recent.total > 0,
      href: "/meetings?new=1",
      actionLabel: recent.total > 0 ? "View" : "Start",
    },
    {
      id: "recording",
      title: "Upload a recording",
      description: "Attach an MP3 or WAV to get notes and a transcript.",
      done: recent.meetings.some((meeting) => meeting.hasAudio),
      href: "/meetings?import=1&mode=file",
      actionLabel: recent.meetings.some((meeting) => meeting.hasAudio) ? "View" : "Start",
    },
    {
      id: "ask-fred",
      title: "Start a chat",
      description: "Ask a question about your meetings from the Home composer.",
      done: chats.length > 0,
      onSelect: focusComposer,
      actionLabel: chats.length > 0 ? "Chat again" : "Chat",
    },
    {
      id: "channel",
      title: "Create a channel",
      description: "Organize conversations and uploads in a channel.",
      done: channelsCount > 0,
      href: "/notebook/uploads",
      actionLabel: channelsCount > 0 ? "View" : "Start",
    },
    {
      id: "integration",
      title: "Connect an integration",
      description: "Link Slack, Gmail, calendar or Notion.",
      done: integrationCount > 0,
      href: "/integrations",
      actionLabel: integrationCount > 0 ? "View" : "Start",
    },
  ];
  const completedSteps = steps.filter((step) => step.done).length;

  return (
    <div className="relative flex min-h-[calc(100dvh-72px)] w-full flex-col px-4 pb-32 sm:px-6">
      <div className="mx-auto flex w-full max-w-[759px] flex-1 flex-col pt-[39px]">
        <RecapBanner
          onOpen={() =>
            toast.info("2026 Recap", "The 2026 Recap is a visual placeholder in this demo.")
          }
        />

        <h1 className="mt-[74px] text-center text-[28px] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
          How can I help you today?
        </h1>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className="mt-[53px] w-full rounded-[16px] border border-[#2a2a2a] bg-[#181818] px-6 pb-3 pt-4 transition-colors focus-within:border-[#3a3a3a]"
        >
          <label htmlFor="home-composer" className="sr-only">
            Ask about your meetings
          </label>
          <textarea
            id="home-composer"
            rows={2}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder="Ask, find, or tell me what to do next"
            className="h-[56px] w-full resize-none bg-transparent text-[16px] leading-relaxed text-ink outline-none placeholder:text-ink-faint"
          />

          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Dropdown
                align="start"
                width={248}
                items={[
                  {
                    id: "upload",
                    label: "Upload a recording",
                    icon: Upload,
                    onSelect: () => router.push("/meetings?import=1&mode=file"),
                  },
                  {
                    id: "paste",
                    label: "Paste a transcript",
                    icon: FileText,
                    onSelect: () => router.push("/meetings?import=1&mode=paste"),
                  },
                  {
                    id: "create",
                    label: "Create a meeting",
                    icon: CalendarPlus,
                    separatorBefore: true,
                    onSelect: () => router.push("/meetings?new=1"),
                  },
                  {
                    id: "schedule",
                    label: "Schedule a meeting",
                    icon: CalendarCheck2,
                    onSelect: () => router.push("/scheduler"),
                  },
                ]}
                trigger={({
                  ref,
                  onClick,
                  "aria-expanded": expanded,
                  "aria-controls": controls,
                }) => (
                  <button
                    ref={ref}
                    type="button"
                    onClick={onClick}
                    aria-expanded={expanded}
                    aria-controls={controls}
                    aria-haspopup="menu"
                    aria-label="Add a meeting or recording"
                    title="Add a meeting or recording"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-ink-dim transition-colors hover:bg-control hover:text-ink"
                  >
                    <Plus className="h-6 w-6" aria-hidden />
                  </button>
                )}
              />

              <button
                type="button"
                onClick={() =>
                  toast.info(
                    "More composer tools",
                    "Additional composer tools are not available in this demo.",
                  )
                }
                aria-label="More composer tools"
                title="More composer tools"
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-dim transition-colors hover:bg-control hover:text-ink"
              >
                <Layers3 className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => router.push("/meetings?import=1&mode=file")}
                aria-label="Import a recording"
                title="Import a recording"
                className="flex h-8 w-8 items-center justify-center rounded-md text-ink-dim transition-colors hover:bg-control hover:text-ink"
              >
                <Mic className="h-[20px] w-[20px]" aria-hidden />
              </button>
              <button
                type="submit"
                aria-label="Send"
                aria-busy={submitting}
                disabled={!value.trim() || submitting}
                className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] bg-[linear-gradient(145deg,#8b5cf6,#6d28d9)] text-white shadow-[0_0_12px_rgba(124,58,237,0.24)] transition-colors hover:bg-[#6d28d9] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-[19px] w-[19px]" aria-hidden />
              </button>
            </div>
          </div>
        </form>

        <div className="mt-[38px] grid w-full grid-cols-2 gap-4 lg:grid-cols-4">
          <ActionCard
            icon={DailyBriefIcon}
            title="Daily Brief"
            subtitle={dailyBrief.trim() ? "Today's brief ready" : "No brief yet"}
            tone="violet"
            onClick={() => router.push("/daily-brief")}
          />
          <ActionCard
            icon={CalendarCheck2}
            title="Meeting Prep"
            subtitle="No upcoming meetings"
            tone="amber"
            onClick={() => router.push("/meeting-prep")}
          />
          <ActionCard
            icon={ListTodo}
            title="Tasks"
            subtitle="Your action items"
            tone="teal"
            onClick={() => router.push("/tasks")}
          />
          <ActionCard
            icon={Video}
            title="Recent meetings"
            subtitle={recentSubtitle}
            tone="purple"
            onClick={() => router.push("/meetings")}
          />
        </div>

        <HomeRecentMeetings
          status={recent.status}
          meetings={recent.meetings}
          error={recent.error}
          onRetry={recent.refetch}
        />
      </div>

      <button
        type="button"
        onClick={() => setGetStartedOpen(true)}
        className="home-get-started fixed bottom-[112px] right-6 z-30 hidden h-[48px] min-w-[181px] items-center justify-center gap-2.5 rounded-full border border-[#2a2a2a] bg-[#181818] px-4 text-[14px] font-medium text-ink-dim shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-colors hover:border-[#3a3a3a] hover:text-ink md:flex"
      >
        <ProgressRing completed={completedSteps} total={steps.length} />
        <span>Get started</span>
        <span className="text-ink-faint">
          {completedSteps}/{steps.length}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setHelpOpen(true)}
        aria-label="Help"
        title="Help"
        className="fixed bottom-10 right-6 z-30 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-[#d9d0ff] text-[#1b142c] shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition-colors hover:bg-[#e4ddff]"
      >
        <CircleHelp className="h-7 w-7" strokeWidth={2} aria-hidden />
      </button>

      <GetStartedModal
        open={getStartedOpen}
        onClose={() => setGetStartedOpen(false)}
        steps={steps}
        completed={completedSteps}
      />
      <HomeHelpModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        onGetStarted={() => setGetStartedOpen(true)}
      />
    </div>
  );
}

export default HomeView;
