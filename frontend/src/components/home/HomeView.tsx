"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowUp, ChevronDown, Layers, Mic, Plus, Smartphone, CloudUpload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useToast } from "@/components/common/Toast";
import {
  DailyBriefIcon,
  NotionIcon,
} from "@/components/sidebar/BrandIcons";
import { cn } from "@/lib/cn";

interface ActionCardProps {
  icon: LucideIcon | typeof DailyBriefIcon | typeof NotionIcon;
  title: string;
  subtitle: string;
  onClick: () => void;
}

function ActionCard({ icon: Icon, title, subtitle, onClick }: ActionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-[140px] w-full flex-col items-start rounded-[12px] border border-line bg-elevated px-5 py-5 text-left transition-colors duration-150 hover:border-line-strong hover:bg-control/40"
    >
      <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] border border-line bg-base text-ink-dim transition-colors group-hover:border-line-strong">
        <Icon className="h-[18px] w-[18px]" aria-hidden />
      </span>
      <span className="mt-5 text-[15.5px] font-semibold leading-none text-ink">
        {title}
      </span>
      <span className="mt-2 text-[13.5px] leading-none text-ink-faint">{subtitle}</span>
    </button>
  );
}

/** Screenshot-matched Home surface: centered prompt, composer and action cards. */
export function HomeView() {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState("");

  useEffect(() => {
    const reset = () => {
      setValue("");
      document.getElementById("home-composer")?.focus();
    };
    window.addEventListener("fireflies:new-chat", reset);

    let pending = false;
    try {
      pending = window.sessionStorage.getItem("fireflies:new-chat") === "1";
      if (pending) window.sessionStorage.removeItem("fireflies:new-chat");
    } catch {
      // Storage can be unavailable; the event listener still handles same-page resets.
    }

    const timer = pending ? window.setTimeout(reset, 0) : null;
    return () => {
      window.removeEventListener("fireflies:new-chat", reset);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, []);

  const submit = () => {
    const question = value.trim();
    if (!question) return;
    router.push(`/askfred?q=${encodeURIComponent(question)}`);
  };

  return (
    <div className="relative flex min-h-[calc(100dvh-72px)] w-full flex-col px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[800px] flex-1 flex-col items-center pt-16 sm:pt-24 xl:-translate-x-3 xl:pt-[152px]">
        <h1 className="text-center text-[29px] font-semibold tracking-[-0.025em] text-ink sm:text-[30px]">
          How can I help you today?
        </h1>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className={cn(
            "mt-10 w-full rounded-[12px] border border-accent/25 bg-elevated px-6 pb-3 pt-4 sm:mt-[68px]",
            "shadow-[0_1px_0_rgba(255,255,255,0.025)_inset,0_0_0_1px_rgba(124,58,237,0.04)]",
            "transition-colors focus-within:border-accent/55",
          )}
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
            className="h-[56px] w-full resize-none bg-transparent text-[16.5px] leading-relaxed text-ink outline-none placeholder:text-ink-faint"
          />

          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => router.push("/meetings?import=1")}
                aria-label="Upload a recording"
                title="Upload a recording"
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-dim transition-colors hover:bg-control hover:text-ink"
              >
                <Plus className="h-6 w-6" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() =>
                  toast.info("Tools", "Recording tools are available from the Capture menu.")
                }
                aria-label="Tools"
                title="Tools"
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-dim transition-colors hover:bg-control hover:text-ink"
              >
                <Layers className="h-[21px] w-[21px]" aria-hidden />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() =>
                  toast.info("Auto model", "Auto picks the fastest available model for each request.")
                }
                className="flex h-8 items-center gap-1.5 rounded-md px-1 text-[14px] font-medium text-ink-dim transition-colors hover:bg-control hover:text-ink"
              >
                Auto
                <ChevronDown className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() =>
                  toast.info("Microphone", "Live microphone capture is not connected in this build.")
                }
                aria-label="Use microphone"
                title="Use microphone"
                className="flex h-8 w-8 items-center justify-center rounded-md text-ink-dim transition-colors hover:bg-control hover:text-ink"
              >
                <Mic className="h-[20px] w-[20px]" aria-hidden />
              </button>
              <button
                type="submit"
                aria-label="Send"
                className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] bg-[linear-gradient(145deg,#8b5cf6,#6d28d9)] text-white shadow-[0_0_12px_rgba(124,58,237,0.24)] transition-colors hover:bg-[#6d28d9]"
              >
                <ArrowUp className="h-[19px] w-[19px]" aria-hidden />
              </button>
            </div>
          </div>
        </form>

        <div className="mt-10 grid w-full grid-cols-1 gap-4 sm:mt-[46px] sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
          <ActionCard
            icon={DailyBriefIcon}
            title="Daily Brief"
            subtitle="No brief yet"
            onClick={() =>
              toast.info("Daily Brief", "No brief yet. Capture or import a meeting to build one.")
            }
          />
          <ActionCard
            icon={NotionIcon}
            title="Connect Notion"
            subtitle="Search every doc"
            onClick={() => router.push("/integrations")}
          />
          <ActionCard
            icon={Smartphone}
            title="Get mobile app"
            subtitle="Record in person"
            onClick={() =>
              toast.info("Mobile app", "The mobile companion is not part of this local demo.")
            }
          />
          <ActionCard
            icon={CloudUpload}
            title="Upload recording"
            subtitle="Get instant AI notes"
            onClick={() => router.push("/meetings?import=1")}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          toast.info("Get started", "Onboarding checklist: 0 of 7 steps complete.")
        }
        className="home-get-started absolute bottom-[150px] right-6 hidden h-[42px] items-center gap-3 rounded-full border border-line bg-elevated px-6 text-[14.5px] font-medium text-ink-dim shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-colors hover:border-line-strong hover:text-ink md:flex"
      >
        <span className="h-[10px] w-[10px] rounded-full border-2 border-[#7c3aed]" aria-hidden />
        Get started · 0/7
      </button>

      <button
        type="button"
        onClick={() =>
          toast.info("Help", "This local clone implements the meeting, transcript and notebook workflows.")
        }
        aria-label="Help"
        title="Help"
        className="absolute bottom-10 right-6 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-[#d9d0ff] text-[29px] font-semibold text-[#1b142c] shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition-colors hover:bg-[#e4ddff]"
      >
        ?
      </button>
    </div>
  );
}

export default HomeView;
