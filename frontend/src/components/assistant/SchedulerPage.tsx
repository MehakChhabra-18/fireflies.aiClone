"use client";

import { ArrowRight, Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { useToast } from "@/components/common/Toast";
import { FredBotsIcon, GmailIcon } from "@/components/sidebar/BrandIcons";
import { CURRENT_USER } from "@/lib/constants";

const CLAIM_KEY = "fireflies-booking-claimed";
const BOOKING_URL = "https://fireflies.local/book/mehak";

export function SchedulerPage() {
  const toast = useToast();
  const [claimed, setClaimed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setClaimed(window.localStorage.getItem(CLAIM_KEY) === "1");
      } catch {
        setClaimed(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const claim = () => {
    setClaimed(true);
    try {
      window.localStorage.setItem(CLAIM_KEY, "1");
    } catch {
      // Session state still reflects the claim.
    }
    toast.success("Booking link ready", BOOKING_URL);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(BOOKING_URL);
      setCopied(true);
      toast.success("Booking link copied", BOOKING_URL);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.info("Copy the booking link", BOOKING_URL);
    }
  };

  return (
    <div className="relative mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-5xl flex-col items-center px-4 py-10 text-center sm:px-6">
      <div className="flex h-8 items-center gap-2 rounded-full border border-line bg-elevated px-3.5 text-[12.5px] text-ink-dim">
        <GmailIcon className="h-4 w-4" />
        {CURRENT_USER.email}
      </div>

      <h1 className="mt-8 text-[34px] font-semibold tracking-[-0.03em] text-ink sm:text-[44px]">
        Claim Your Booking Link
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-dim">
        It&apos;s free and only takes a minute to set up. Connect your calendar to get started.
      </p>

      {claimed ? (
        <div className="mt-8 w-full max-w-md rounded-xl border border-line bg-elevated p-3">
          <p className="text-left text-[11px] font-medium uppercase tracking-wider text-ink-faint">
            Your booking link
          </p>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-md bg-base px-3 py-2 text-left text-[12.5px] text-ink">
              {BOOKING_URL}
            </code>
            <button
              type="button"
              onClick={() => void copy()}
              className="flex h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-[12px] font-medium text-white transition-colors hover:bg-accent-strong"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={claim}
          className="mt-8 flex h-12 items-center gap-2 rounded-lg bg-[linear-gradient(145deg,#7c3aed,#6d28d9)] px-6 text-[15px] font-semibold text-white shadow-[0_10px_30px_rgba(124,58,237,0.24)] transition-colors hover:bg-[#6d28d9]"
        >
          Get Started
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      )}

      <p className="mt-8 text-[13px] text-ink-faint">
        Read only, FireFlies AI Clone asks before it writes anything.
      </p>

      <div className="mt-8 w-full max-w-[360px] rounded-xl border border-line bg-elevated p-4">
        <div className="grid grid-cols-3 gap-2 text-[11px] text-ink-faint">
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {Array.from({ length: 9 }).map((_, index) => (
            <span
              key={index}
              className={
                index === 4
                  ? "h-7 rounded bg-[#20154d] ring-1 ring-inset ring-accent/30"
                  : "h-7 rounded bg-[#1b1b20]"
              }
            />
          ))}
        </div>
        <div className="mt-5 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-left">
          <FredBotsIcon className="h-7 w-7 shrink-0" />
          <span className="text-[12.5px] text-ink-dim">Fred suggests</span>
          <span className="text-[13px] font-semibold text-ink">1:00 PM</span>
        </div>
      </div>

      <div className="absolute bottom-6 right-6 hidden items-center gap-2.5 rounded-full border border-line bg-elevated px-4 py-2 text-[12.5px] font-medium text-ink-dim shadow-[0_8px_24px_rgba(0,0,0,0.2)] md:flex">
        <span className="h-2.5 w-2.5 rounded-full border-2 border-accent" aria-hidden />
        Get started · 1/7
      </div>
    </div>
  );
}

export default SchedulerPage;
