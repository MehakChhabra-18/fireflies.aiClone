"use client";

import {
  ChevronDown,
  Link2,
  Pencil,
  Search,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

import { useToast } from "@/components/common/Toast";
import { SlackIcon } from "@/components/sidebar/BrandIcons";
import { cn } from "@/lib/cn";

interface Skill {
  id: string;
  name: string;
  description: string;
  uses: string;
  tone: string;
}

const SKILLS: Skill[] = [
  {
    id: "automation-finder",
    name: "Automation Finder",
    description: "Identify tasks that could benefit from automation.",
    uses: "72.6k",
    tone: "from-[#7c3aed] to-[#3b82f6]",
  },
  {
    id: "process-improvement",
    name: "Process Improvement",
    description: "Find recurring friction and suggest process improvements.",
    uses: "59.6k",
    tone: "from-[#34d399] to-[#0f766e]",
  },
  {
    id: "feature-requirements",
    name: "Feature Requirements",
    description: "Turn meeting notes into structured feature requirements.",
    uses: "58.1k",
    tone: "from-[#93c5fd] to-[#2563eb]",
  },
];

export function AiSkillsPage() {
  const toast = useToast();
  const [selected, setSelected] = useState(SKILLS[0].id);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    "process-improvement": true,
  });
  const [bannerOpen, setBannerOpen] = useState(true);
  const [tab, setTab] = useState<"discover" | "active" | "feed">("discover");

  const skill = useMemo(
    () => SKILLS.find((item) => item.id === selected) ?? SKILLS[0],
    [selected],
  );
  const enabledCount = Object.values(enabled).filter(Boolean).length;

  const toggle = (id: string) => {
    setEnabled((current) => {
      const next = { ...current, [id]: !current[id] };
      if (next[id]) {
        toast.info("Enable Skill", "This local demo toggles the skill UI only.");
      }
      return next;
    });
  };

  return (
    <div className="flex h-[calc(100dvh-72px)] w-full flex-col overflow-y-auto">
      {bannerOpen ? (
        <div className="relative flex min-h-[52px] shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-line bg-elevated/40 px-10 py-2 text-center text-[12.5px] text-ink-dim sm:text-[13.5px]">
          <Sparkles className="h-4 w-4 text-accent-ink" aria-hidden />
          <strong className="font-semibold text-ink">Meet AI Skills</strong>
          <span>— Automate meeting insights, follow-ups, and reports.</span>
          <button
            type="button"
            onClick={() => toast.info("AI Skills", "A local UI demo of skill automation.")}
            className="text-accent-ink hover:text-ink"
          >
            See how it works →
          </button>
          <button
            type="button"
            onClick={() => setBannerOpen(false)}
            aria-label="Dismiss banner"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink sm:right-5"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}

      <div className="border-b border-line px-6">
        <div className="mx-auto flex h-[54px] max-w-[1640px] items-center gap-5 sm:gap-8">
          {(
            [
              ["discover", "Discover"],
              ["active", `Active Skills (${enabledCount})`],
              ["feed", "Feed"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "relative h-full whitespace-nowrap text-[14px] font-medium transition-colors",
                tab === id ? "text-ink" : "text-ink-dim hover:text-ink",
              )}
            >
              {label}
              {tab === id ? (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-accent" />
              ) : null}
            </button>
          ))}
          <button
            type="button"
            onClick={() => toast.info("Create Skill", "Custom skill creation is a local UI demo.")}
            className="ml-auto flex h-9 shrink-0 items-center gap-2 rounded-md bg-accent px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-accent-strong"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            <span className="hidden sm:inline">Create Skill</span>
            <span className="sr-only sm:hidden">Create Skill</span>
          </button>
        </div>
      </div>

      {tab === "discover" ? (
      <div className="mx-auto grid w-full max-w-[1640px] flex-1 grid-cols-1 gap-8 px-6 py-6 xl:grid-cols-[600px_minmax(0,830px)] xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-elevated px-3 text-left text-[13px] text-ink sm:min-w-[300px] sm:flex-none"
            >
              <span className="text-ink-faint">{"<>"}</span>
              Engineering
              <ChevronDown className="ml-auto h-4 w-4 text-ink-faint" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => toast.info("Search", "Skill search is a local UI demo.")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-elevated text-ink-faint hover:text-ink"
            >
              <Search className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <ul className="mt-4 space-y-2">
            {SKILLS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelected(item.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors",
                    selected === item.id
                      ? "border-accent/70 bg-elevated"
                      : "border-transparent bg-elevated/40 hover:bg-elevated",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br text-white",
                      item.tone,
                    )}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-ink">
                      {item.name}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-faint">
                      <SlackIcon className="h-3 w-3" />
                      FireFlies AI Clone
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-[11.5px] text-ink-faint">
                    <Zap className="h-3 w-3" aria-hidden />
                    {item.uses}
                  </span>
                  <span
                    role="switch"
                    aria-checked={Boolean(enabled[item.id])}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggle(item.id);
                    }}
                    className={cn(
                      "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                      enabled[item.id] ? "bg-accent" : "bg-line-strong",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
                        enabled[item.id] ? "translate-x-[18px]" : "translate-x-0.5",
                      )}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-surface p-6">
          <div className="flex items-start justify-between">
            <span
              className={cn(
                "flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg",
                skill.tone,
              )}
            >
              <Sparkles className="h-8 w-8" aria-hidden />
            </span>
            <button
              type="button"
              onClick={() => toast.info("Copy Link", "Skill links are a local UI demo.")}
              className="flex items-center gap-1.5 text-[12px] text-ink-dim hover:text-ink"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden />
              Copy Link
            </button>
          </div>

          <h1 className="mt-8 text-[24px] font-semibold tracking-tight text-ink">{skill.name}</h1>
          <p className="mt-2 max-w-[560px] text-[14px] leading-relaxed text-ink-dim">
            {skill.description}
          </p>
          <p className="mt-4 flex items-center gap-2 text-[12px] text-ink-faint">
            <SlackIcon className="h-4 w-4" />
            FireFlies AI Clone
            <Zap className="ml-3 h-3.5 w-3.5" aria-hidden />
            {skill.uses}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggle(skill.id)}
              className="flex h-9 items-center rounded-md bg-accent px-4 text-[12.5px] font-medium text-white hover:bg-accent-strong"
            >
              {enabled[skill.id] ? "Disable" : "Enable"}
            </button>
            <button
              type="button"
              onClick={() => toast.info("Try Skill", "Skill execution is a local UI demo.")}
              className="flex h-9 items-center gap-1.5 rounded-md border border-line bg-elevated px-3 text-[12.5px] text-ink hover:border-line-strong"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Try Skill
            </button>
            <button
              type="button"
              onClick={() => toast.info("Edit Skill", "Skill editing is a local UI demo.")}
              className="ml-auto flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-[12.5px] text-ink-dim hover:text-ink"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
              Edit
            </button>
          </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-line bg-elevated px-5 py-4">
            <SlackIcon className="h-7 w-7" />
            <p className="text-[13.5px] text-ink-dim">
              <strong className="text-ink">Get insights on Slack</strong> — Receive skills output to
              your Slack channel.
            </p>
            <button
              type="button"
              onClick={() => toast.info("Slack", "Slack connection is a local UI demo.")}
              className="ml-auto text-[12.5px] text-accent-ink hover:text-ink"
            >
              Connect
            </button>
          </div>
        </div>
      </div>
      ) : tab === "active" ? (
        <div className="mx-auto w-full max-w-[1640px] flex-1 px-6 py-6">
          {enabledCount === 0 ? (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-elevated">
                <Sparkles className="h-6 w-6 text-ink-faint" aria-hidden />
              </span>
              <h2 className="mt-5 text-[18px] font-semibold text-ink">No active skills yet</h2>
              <p className="mt-2 max-w-[360px] text-[13px] leading-relaxed text-ink-dim">
                Enable a skill from Discover and it will show up here, ready to run on your
                meetings.
              </p>
              <button
                type="button"
                onClick={() => setTab("discover")}
                className="mt-5 flex h-9 items-center rounded-md bg-accent px-4 text-[12.5px] font-medium text-white hover:bg-accent-strong"
              >
                Browse skills
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {SKILLS.filter((item) => enabled[item.id]).map((item) => (
                <div key={item.id} className="rounded-xl border border-line bg-surface p-5">
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-to-br text-white",
                      item.tone,
                    )}
                  >
                    <Sparkles className="h-5 w-5" aria-hidden />
                  </span>
                  <h2 className="mt-4 text-[15px] font-semibold text-ink">{item.name}</h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-dim">{item.description}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="flex items-center gap-1 text-[11.5px] text-ink-faint">
                      <Zap className="h-3 w-3" aria-hidden />
                      {item.uses} runs
                    </span>
                    <button
                      type="button"
                      onClick={() => toggle(item.id)}
                      className="ml-auto text-[12px] text-ink-dim hover:text-ink"
                    >
                      Disable
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[1640px] flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-elevated">
            <Zap className="h-6 w-6 text-ink-faint" aria-hidden />
          </span>
          <h2 className="mt-5 text-[18px] font-semibold text-ink">No skill activity yet</h2>
          <p className="mt-2 max-w-[380px] text-[13px] leading-relaxed text-ink-dim">
            When a skill runs on your meetings or uploads, its output will appear in this feed.
          </p>
        </div>
      )}
    </div>
  );
}

export default AiSkillsPage;
