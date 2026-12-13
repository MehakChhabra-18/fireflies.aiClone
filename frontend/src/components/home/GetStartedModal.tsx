"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { cn } from "@/lib/cn";

export interface GetStartedStep {
  id: string;
  title: string;
  description: string;
  done: boolean;
  href?: string;
  onSelect?: () => void;
  actionLabel?: string;
}

export interface GetStartedModalProps {
  open: boolean;
  onClose: () => void;
  steps: GetStartedStep[];
  completed: number;
}

/** Real onboarding checklist opened from the Home Get started pill. */
export function GetStartedModal({
  open,
  onClose,
  steps,
  completed,
}: GetStartedModalProps) {
  const total = steps.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Get started"
      description="A few real steps to get the most out of FireFlies AI Clone."
      size="md"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="flex items-center justify-between text-[12px] text-ink-faint">
        <span>
          {completed} of {total} complete
        </span>
        <span>{percent}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-control" aria-hidden>
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ul className="mt-4 space-y-2">
        {steps.map((step) => {
          const actionLabel = step.actionLabel ?? (step.done ? "View" : "Start");
          const actionClass =
            "ml-2 flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-ink-dim transition-colors hover:bg-elevated hover:text-ink";
          return (
            <li
              key={step.id}
              className={cn(
                "flex items-start gap-3 rounded-lg border px-3.5 py-3",
                step.done ? "border-line bg-surface" : "border-line/70 bg-elevated/40",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                  step.done
                    ? "border-success/40 bg-success/15 text-success"
                    : "border-line-strong text-transparent",
                )}
                aria-hidden
              >
                <Check className="h-3 w-3" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-ink">{step.title}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-ink-faint">
                  {step.description}
                </p>
              </div>
              {step.href ? (
                <Link href={step.href} onClick={onClose} className={actionClass}>
                  {actionLabel}
                  <ArrowRight className="h-3 w-3" aria-hidden />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    step.onSelect?.();
                    onClose();
                  }}
                  className={actionClass}
                >
                  {actionLabel}
                  <ArrowRight className="h-3 w-3" aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

export default GetStartedModal;
