"use client";

import {
  ChevronUp,
  Headphones,
  MessageCircle,
  Mic,
  PhoneOff,
  Play,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/common/Toast";
import { CURRENT_USER } from "@/lib/constants";
import { cn } from "@/lib/cn";

const AGENTS = [
  {
    name: "Screening Interview Agent",
    description: "Hire faster with automatic screening calls that assess candidate skills.",
    color: "#d946ef",
  },
  {
    name: "Discovery Call Agent",
    description: "Qualify prospects with focused discovery calls that uncover needs and buying signals.",
    color: "#14b8a6",
  },
  {
    name: "Progress Check-In Agent",
    description: "Keep teams aligned with quick check-ins that surface blockers and next steps.",
    color: "#a78bfa",
  },
  {
    name: "User Testimonial Agent",
    description: "Capture real customer stories and turn them into ready-to-use testimonials.",
    color: "#60a5fa",
  },
  {
    name: "Performance Review Agent",
    description: "Run consistent one-on-one reviews and capture feedback, goals, and growth areas.",
    color: "#d946ef",
  },
  {
    name: "User Research Agent",
    description: "Run one-on-one user interviews at scale and uncover real product insights.",
    color: "#f59e0b",
  },
  {
    name: "Customer Support Agent",
    description: "Resolve issues faster with guided support calls that capture context and next steps.",
    color: "#a78bfa",
  },
] as const;

export function VoiceAgentsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<"discover" | "mine">("discover");
  const [bannerOpen, setBannerOpen] = useState(true);

  return (
    <div className="relative flex h-[calc(100dvh-72px)] w-full flex-col overflow-y-auto">
      <div className="flex h-[80px] shrink-0 items-center justify-center gap-10 border-b border-line">
        {(
          [
            ["discover", "Discover"],
            ["mine", "My Voice Agents"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "relative h-full px-2 text-[14px] font-medium transition-colors",
              tab === id ? "text-ink" : "text-ink-dim hover:text-ink",
            )}
          >
            {label}
            {tab === id ? (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-accent" />
            ) : null}
          </button>
        ))}
      </div>

      {tab === "discover" ? (
        <>
          <div className="relative shrink-0 overflow-hidden bg-[radial-gradient(120%_130%_at_18%_0%,rgba(148,163,184,0.28),transparent_58%),radial-gradient(90%_110%_at_85%_100%,rgba(45,212,191,0.16),transparent_62%),linear-gradient(115deg,#3d4858_0%,#4a3f62_40%,#3a2f55_66%,#2c4448_100%)] px-6 py-8 sm:px-10 lg:px-16 lg:py-10">
            <div className="mx-auto grid max-w-[1540px] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_420px]">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-[26px] font-semibold tracking-tight text-white sm:text-[28px]">
                    Experience Voice Agents
                  </h1>
                  <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[11.5px] text-white/85">
                    <Sparkles className="h-3.5 w-3.5 text-[#8ee7dd]" aria-hidden />
                    50 free AI credits
                  </span>
                </div>
                <p className="mt-3 max-w-[430px] text-[14px] leading-relaxed text-white/80">
                  Voice Agents handle your calls, ask the right questions, and deliver clear insights.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      toast.info("Try It Live", "Live voice agents are not connected in this demo.")
                    }
                    className="flex h-10 items-center gap-2 rounded-md bg-[linear-gradient(145deg,#8b5cf6,#6d28d9)] px-5 text-[14px] font-semibold text-white shadow-[0_6px_18px_rgba(109,40,217,0.35)]"
                  >
                    <Headphones className="h-4 w-4" aria-hidden />
                    Try It Live
                  </button>
                  <button
                    type="button"
                    onClick={() => toast.info("Watch Demo", "Demo video is not part of this build.")}
                    className="flex h-10 items-center gap-2 rounded-md border border-white/15 bg-black/25 px-5 text-[14px] font-medium text-white transition-colors hover:bg-black/35"
                  >
                    <Play className="h-4 w-4" aria-hidden />
                    Watch Demo
                  </button>
                </div>
              </div>

              <div className="relative hidden pr-12 lg:block">
                <div className="absolute -left-32 top-6 rounded-xl bg-[#d8d5e6] px-4 py-3 text-[13px] text-[#221c33] shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                  How do you handle tight deadlines?
                </div>
                <div className="ml-auto w-[300px] rounded-xl border border-accent/40 bg-[#0b0718] p-4 shadow-2xl">
                  <div className="flex h-[176px] items-center justify-center">
                    <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-[radial-gradient(circle,#a855f7_0%,#6d28d9_45%,#1b0f3a_72%,transparent_74%)] shadow-[0_0_54px_rgba(124,58,237,0.55)]">
                      <span className="absolute inset-2 rounded-full border border-white/10" aria-hidden />
                      <Headphones className="h-9 w-9 text-white" aria-hidden />
                    </div>
                  </div>
                  <p className="text-[11.5px] text-white/70">Acme&apos;s Voice Agent</p>
                </div>
                <div className="mt-3 flex justify-center">
                  <div className="flex items-center gap-1 rounded-full bg-black/45 p-1">
                    <button
                      type="button"
                      onClick={() => toast.info("Microphone", "Live calls are a local UI demo.")}
                      aria-label="Mute microphone"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Mic className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => toast.info("Audio", "Call settings are a local UI demo.")}
                      aria-label="Call settings"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => toast.info("End call", "Live calls are a local UI demo.")}
                      aria-label="End call"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ef4444] text-white transition-colors hover:bg-[#dc2626]"
                    >
                      <PhoneOff className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
            </div>
          </div>

          <div className="mx-auto w-full max-w-[1668px] shrink-0 px-6 sm:px-10 lg:px-16">
            {bannerOpen ? (
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-[#1f6f6a] bg-[#0c2b2a] px-5 py-3.5 text-[13px] text-[#d1faf5]">
                <Headphones className="h-4 w-4 text-[#5eead4]" aria-hidden />
                <strong className="font-semibold">Try Voice Cloning</strong>
                <span>— Make your agent sound exactly like you in 30 seconds.</span>
                <button
                  type="button"
                  onClick={() =>
                    toast.info("Create Voice Agent", "Voice cloning is a local UI demo.")
                  }
                  className="ml-auto text-[#8ee7dd] transition-colors hover:text-white"
                >
                  Create Voice Agent
                </button>
                <button type="button" onClick={() => setBannerOpen(false)} aria-label="Dismiss">
                  <X className="h-4 w-4 text-[#8ee7dd]" aria-hidden />
                </button>
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-semibold text-ink">
                  {CURRENT_USER.name.toUpperCase()}, set up your Voice Agent in 2 minutes
                </h2>
                <button
                  type="button"
                  onClick={() => toast.info("Feedback", "Feedback is a local UI demo.")}
                  className="mt-2 flex items-center gap-1.5 text-[12.5px] text-ink-faint transition-colors hover:text-ink"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden />
                  Share Feedback
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  toast.info("Custom Agent", "Custom voice agents are a local UI demo.")
                }
                className="flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-[13px] font-medium text-white transition-colors hover:bg-accent-strong"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Custom Agent
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 pb-10 sm:grid-cols-2">
              {AGENTS.map((agent) => (
                <div
                  key={agent.name}
                  className="rounded-xl border border-line bg-[#1b1b1e] p-6"
                >
                  <span
                    className="flex h-[52px] w-[52px] items-center justify-center rounded-[10px]"
                    style={{ backgroundColor: agent.color }}
                  >
                    <span className="text-[24px] font-black leading-none text-white">M</span>
                  </span>
                  <h3 className="mt-5 text-[16.5px] font-semibold text-ink">{agent.name}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-ink-dim">
                    {agent.description}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      toast.info(
                        `Set up ${agent.name}`,
                        "Voice agent setup is a local UI demo; no agent is created.",
                      )
                    }
                    className="mt-5 flex h-9 items-center rounded-md border border-line bg-elevated px-3.5 text-[13px] font-medium text-ink transition-colors hover:border-line-strong"
                  >
                    Set-Up
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-elevated">
            <Headphones className="h-6 w-6 text-ink-faint" aria-hidden />
          </span>
          <h2 className="mt-5 text-[20px] font-semibold text-ink">No voice agents yet</h2>
          <p className="mt-2 max-w-[420px] text-[13.5px] leading-relaxed text-ink-dim">
            Create a custom voice agent to answer calls, ask the right questions, and share clear
            insights after every conversation.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setTab("discover")}
              className="flex h-10 items-center rounded-md border border-line bg-elevated px-4 text-[13px] font-medium text-ink transition-colors hover:border-line-strong"
            >
              Discover agents
            </button>
            <button
              type="button"
              onClick={() =>
                toast.info("Custom Agent", "Custom voice agents are a local UI demo.")
              }
              className="flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-[13px] font-medium text-white transition-colors hover:bg-accent-strong"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Custom Agent
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => toast.info("Get started", "Onboarding checklist: 1 of 7 steps complete.")}
        className="fixed bottom-[116px] right-6 z-30 hidden h-10 items-center gap-2.5 rounded-full border border-line bg-[#17171a] px-4 text-[12.5px] font-medium text-ink shadow-[0_8px_24px_rgba(0,0,0,0.35)] lg:flex"
      >
        <span className="h-2.5 w-2.5 rounded-full border-2 border-accent" aria-hidden />
        Get started · 1/7
      </button>
      <button
        type="button"
        onClick={() => toast.info("Help", "Voice Agents is a local UI demo.")}
        aria-label="Help"
        className="fixed bottom-6 right-6 z-30 hidden h-12 w-12 items-center justify-center rounded-full border border-line bg-[#2b2b2e] text-[24px] font-semibold text-white shadow-lg lg:flex"
      >
        ?
      </button>
    </div>
  );
}

export default VoiceAgentsPage;
