"use client";

import { Smile, Star, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { Logo } from "@/components/sidebar/Logo";
import { RailBoltIcon } from "@/components/sidebar/RailIcons";
import { RAIL_BOTTOM_NAV, RAIL_NAV } from "@/lib/constants";
import { cn } from "@/lib/cn";
import type { NavIcon, NavItem } from "@/types/nav";

function isActive(pathname: string, match?: string | string[]): boolean {
  if (!match) return false;
  const matches = Array.isArray(match) ? match : [match];
  return matches.some((value) =>
    value === "/" ? pathname === "/" : pathname.startsWith(value),
  );
}

const railButtonClass =
  "rail-link group relative flex h-[39px] w-[46px] items-center justify-center rounded-[8px] border border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60";

const railTooltipClass =
  "pointer-events-none absolute left-[calc(100%+22px)] top-1/2 z-[60] -translate-y-1/2 whitespace-nowrap rounded-lg border border-[#3a3a3f] bg-[#2a2a2e] px-3 py-2 text-[13px] font-medium text-ink opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.38)] transition-opacity delay-100 duration-150 group-hover:opacity-100 group-focus-visible:opacity-100";

function RailTooltip({ label }: { label: string }) {
  return (
    <span aria-hidden className={railTooltipClass}>
      <span className="absolute -left-[5px] top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-b border-l border-[#3a3a3f] bg-[#2a2a2e]" />
      {label}
    </span>
  );
}

function RailLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={cn(
        railButtonClass,
        active ? "bg-control text-ink" : "text-[#a6a6ae] hover:bg-control/70 hover:text-ink",
      )}
    >
      <Icon className="relative h-[20px] w-[20px]" strokeWidth={1.65} aria-hidden />
      <RailTooltip label={item.label} />
    </Link>
  );
}

function RailButton({
  icon: Icon,
  label,
  tooltipLabel,
  onClick,
  active = false,
  dot = false,
  iconClassName,
}: {
  icon: NavIcon;
  label: string;
  tooltipLabel?: string;
  onClick: () => void;
  active?: boolean;
  dot?: boolean;
  iconClassName?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        railButtonClass,
        active ? "bg-control text-ink" : "text-[#a6a6ae] hover:bg-control/70 hover:text-ink",
      )}
    >
      <Icon
        className={cn("relative h-[20px] w-[20px]", iconClassName)}
        strokeWidth={1.65}
        aria-hidden
      />
      {dot ? (
        <span
          className="absolute right-[6px] top-[6px] h-[6px] w-[6px] rounded-full bg-success ring-2 ring-sidebar"
          aria-hidden
        />
      ) : null}
      <RailTooltip label={tooltipLabel ?? label} />
    </button>
  );
}

/** Narrow icon rail that anchors the whole application. */
export function AppRail({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const toast = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState("");

  const topItems = RAIL_NAV.slice(0, 5);
  const middleItems = RAIL_NAV.slice(5);

  const sendInvite = () => {
    const email = inviteEmail.trim();
    if (!email || !email.includes("@")) {
      toast.error("Enter an email", "Use a valid email address to send an invite.");
      return;
    }
    toast.success(
      "Invite ready",
      `We'll invite ${email} once email delivery is connected in this demo.`,
    );
    setInviteOpen(false);
    setInviteEmail("");
  };

  const closeFeedback = () => {
    setFeedbackOpen(false);
    setRating(0);
    setFeedbackText("");
  };

  const submitFeedback = () => {
    toast.success("Thanks for the feedback", "Saved locally in this demo.");
    closeFeedback();
  };

  return (
    <nav
      aria-label="Product navigation"
      className="app-rail flex h-full w-[68px] shrink-0 flex-col items-center border-r border-line/70 bg-sidebar pt-[36px]"
    >
      <Link
        href="/home"
        onClick={onNavigate}
        aria-label="FireFlies AI Clone home"
        className="app-rail-logo flex h-[29px] w-[29px] -translate-x-[1px] items-center justify-center"
      >
        <Logo size={25} ringOffsetClassName="ring-offset-sidebar" />
      </Link>

      <div className="app-rail-top mt-[20px] flex flex-col items-center gap-[3px]">
        {topItems.map((item) => (
          <RailLink
            key={`${item.label}-${item.href}`}
            item={item}
            active={isActive(pathname, item.activeMatch)}
            onNavigate={onNavigate}
          />
        ))}
      </div>

      <span className="rail-divider my-[12.5px] h-px w-[38px] bg-line/80" aria-hidden />

      <div className="flex flex-col items-center">
        {middleItems.map((item) => (
          <RailLink
            key={`${item.label}-${item.href}`}
            item={item}
            active={isActive(pathname, item.activeMatch)}
            onNavigate={onNavigate}
          />
        ))}
      </div>

      <span className="rail-divider my-[10px] h-px w-[38px] bg-line/80" aria-hidden />

      <RailButton
        icon={RailBoltIcon}
        label="Upgrade"
        onClick={() =>
          toast.info("Upgrade", "Plan upgrades are not available in this local demo.")
        }
        dot
      />

      <div className="app-rail-bottom mt-auto flex flex-col items-center gap-[3px] pb-[11px]">
        <RailButton
          icon={UserPlus}
          label="Create team"
          tooltipLabel="Create Team"
          onClick={() => setInviteOpen(true)}
        />
        {RAIL_BOTTOM_NAV.map((item) => (
          <RailLink
            key={`${item.label}-${item.href}`}
            item={item}
            active={isActive(pathname, item.activeMatch)}
            onNavigate={onNavigate}
          />
        ))}
        <RailButton
          icon={Smile}
          label="Give feedback"
          tooltipLabel="Give Feedback"
          iconClassName="translate-y-[8px]"
          onClick={() => setFeedbackOpen(true)}
        />
      </div>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite teammates"
        description="Bring your team into FireFlies AI Clone so notes, tasks and channels stay shared."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={sendInvite}>
              Send invite
            </Button>
          </>
        }
      >
        <label htmlFor="invite-email" className="block text-[12px] font-medium text-ink-dim">
          Email address
        </label>
        <input
          id="invite-email"
          type="email"
          value={inviteEmail}
          onChange={(event) => setInviteEmail(event.target.value)}
          placeholder="teammate@company.com"
          className="mt-1.5 h-9 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
        />
        <p className="mt-3 text-[12px] leading-relaxed text-ink-faint">
          Invites are a local demo; no email is sent from this build.
        </p>
      </Modal>

      <Modal
        open={feedbackOpen}
        onClose={closeFeedback}
        title="Love the new Home?"
        description="Your feedback matters! Help us make FireFlies AI Clone even better for you."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeFeedback}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submitFeedback}>
              Share
            </Button>
          </>
        }
      >
        <p className="text-[13px] font-medium text-ink">Rate your experience</p>
        <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="Rate your experience">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              aria-pressed={rating === value}
              className="rounded-md p-0.5 transition-colors hover:text-warning focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            >
              <Star
                className={cn(
                  "h-5 w-5",
                  value <= rating ? "fill-warning text-warning" : "text-ink-faint",
                )}
                aria-hidden
              />
            </button>
          ))}
        </div>

        <label
          htmlFor="sidebar-feedback"
          className="mt-5 block text-[13px] font-medium text-ink"
        >
          Feedback
        </label>
        <textarea
          id="sidebar-feedback"
          value={feedbackText}
          onChange={(event) => setFeedbackText(event.target.value)}
          placeholder="Help us understand more… (Optional)"
          maxLength={1000}
          className="mt-2 min-h-[96px] w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-[13px] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/60"
        />
      </Modal>
    </nav>
  );
}

export default AppRail;
