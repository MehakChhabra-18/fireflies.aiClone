"use client";

import { Check, Download, Plus, Sparkles, Wand2, X } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/common/Toast";
import { BotAvatar } from "@/components/bots/BotAvatar";
import { addBot } from "@/lib/bots";
import { cn } from "@/lib/cn";

const COLORS = ["#a78bfa", "#c4b5fd", "#5eead4", "#fdba74", "#7dd3fc", "#f9a8d4", "#d4d4d8"];
const BACKGROUNDS = ["#2c1a4d", "#1a2f57", "#0f4a45", "#4d3814", "#4d1f33", "#1c3524", "#3a3a44"];
const OUTFITS = [
  { label: "Classic", emoji: "🤖" },
  { label: "Business", emoji: "💼" },
  { label: "Detective", emoji: "🕵️" },
  { label: "Scientist", emoji: "🥼" },
  { label: "Doctor", emoji: "🩺" },
  { label: "Chef", emoji: "👨‍🍳" },
  { label: "Gardener", emoji: "🌱" },
  { label: "Beach day", emoji: "🏖️" },
  { label: "American foot...", emoji: "🏈" },
  { label: "Soccer player", emoji: "⚽" },
];
const ROLES = [
  { label: "Account Executive", description: "Find deal risks and missing next steps." },
  { label: "Customer Success", description: "Spot renewal risks and prepare follow-ups." },
  { label: "Support", description: "Group related tickets and prepare triage notes." },
  { label: "On-call", description: "Bring incidents and unresolved follow-ups together." },
];

export interface CreateBotWizardProps {
  open: boolean;
  onClose: () => void;
  onCreated: (name: string) => void;
}

export function CreateBotWizard({ open, onClose, onCreated }: CreateBotWizardProps) {
  const toast = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState("Start from scratch");
  const [color, setColor] = useState(COLORS[0]);
  const [background, setBackground] = useState(BACKGROUNDS[0]);
  const [outfit, setOutfit] = useState("Classic");
  const [name, setName] = useState("");

  if (!open) return null;

  const reset = () => {
    setStep(1);
    setRole("Start from scratch");
    setColor(COLORS[0]);
    setBackground(BACKGROUNDS[0]);
    setOutfit("Classic");
    setName("");
  };

  const close = () => {
    reset();
    onClose();
  };

  const create = () => {
    const clean = name.trim();
    if (!clean) {
      toast.error("Name your bot", "Enter a name before creating the bot.");
      return;
    }
    addBot({ name: clean, color, background, outfit });
    toast.success("Bot created", `"${clean}" is ready in your local bots list.`);
    onCreated(clean);
    close();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4">
      <div
        className="relative flex h-[min(760px,calc(100dvh-80px))] w-full max-w-[1400px] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Create a Bot"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-5 top-5 z-20 flex h-8 w-8 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto px-8 py-7">
          {step === 1 ? (
            <>
              <h1 className="text-[24px] font-semibold tracking-tight text-ink">Create a Bot</h1>
              <p className="mt-1 text-[14px] text-ink-dim">
                Pick a starting point. You can change direction in chat.
              </p>

              <div className="mt-6 space-y-1">
                <button
                  type="button"
                  onClick={() => setRole("Start from scratch")}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors",
                    role === "Start from scratch"
                      ? "border-line-strong bg-elevated"
                      : "border-transparent hover:bg-elevated/60",
                  )}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-control text-ink">
                    <Plus className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="text-[13.5px] text-ink">
                    <strong>Start from scratch:</strong> A blank Bot you shape in chat.
                  </span>
                  {role === "Start from scratch" ? (
                    <Check className="ml-auto h-4 w-4 text-ink" aria-hidden />
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toast.info("Copy a Bot", "Importing a bot from another tool is not connected.")
                  }
                  className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors hover:bg-elevated/60"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-control text-ink-faint">
                    <Download className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="text-[13.5px] text-ink">
                    <strong>Copy a Bot from another tool:</strong> Bring over what it already does.
                  </span>
                </button>
              </div>

              <p className="mt-6 text-[13px] font-semibold text-ink-dim">By role</p>
              <div className="mt-2 space-y-1">
                {ROLES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setRole(item.label)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left transition-colors",
                      role === item.label ? "bg-elevated" : "hover:bg-elevated/60",
                    )}
                  >
                    <span className="text-[18px]" aria-hidden>
                      🤖
                    </span>
                    <span className="text-[13.5px] text-ink">
                      <strong>{item.label}:</strong>{" "}
                      <span className="text-ink-dim">{item.description}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between pt-8">
                <div className="flex items-center gap-1.5">
                  <span className="h-1 w-5 rounded-full bg-accent" />
                  <span className="h-1 w-5 rounded-full bg-line-strong" />
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex h-10 items-center rounded-md bg-accent px-5 text-[13px] font-medium text-white transition-colors hover:bg-accent-strong"
                >
                  Continue
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-[24px] font-semibold tracking-tight text-ink">Make your Bot yours</h1>
              <p className="mt-1 text-[14px] text-ink-dim">
                Your Bot&apos;s look is just for fun. It doesn&apos;t change what it can do.
              </p>

              <p className="mt-6 text-[13px] font-semibold text-ink">Color</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    aria-label={`Color ${swatch}`}
                    className={cn(
                      "h-8 w-8 rounded-md border-2 transition-transform hover:scale-105",
                      color === swatch ? "border-white" : "border-transparent",
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>

              <p className="mt-5 text-[13px] font-semibold text-ink">Background</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {BACKGROUNDS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setBackground(swatch)}
                    aria-label={`Background ${swatch}`}
                    className={cn(
                      "h-8 w-8 rounded-md border-2 transition-transform hover:scale-105",
                      background === swatch ? "border-white" : "border-transparent",
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>

              <p className="mt-5 text-[13px] font-semibold text-ink">Outfit</p>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {OUTFITS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setOutfit(item.label)}
                    className={cn(
                      "flex h-[92px] flex-col items-center justify-center rounded-lg border text-[11px] transition-colors",
                      outfit === item.label
                        ? "border-accent bg-accent-soft text-ink"
                        : "border-line bg-elevated/50 text-ink-dim hover:border-line-strong",
                    )}
                  >
                    <span className="text-[24px]" aria-hidden>
                      {item.emoji}
                    </span>
                    <span className="mt-1 max-w-[72px] truncate">{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between pt-6">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-[13px] text-ink-dim transition-colors hover:text-ink"
                >
                  Back
                </button>
                <div className="flex items-center gap-1.5">
                  <span className="h-1 w-5 rounded-full bg-accent" />
                  <span className="h-1 w-5 rounded-full bg-accent" />
                </div>
                <button
                  type="button"
                  onClick={create}
                  className="flex h-10 items-center rounded-md bg-accent px-5 text-[13px] font-medium text-white transition-colors hover:bg-accent-strong"
                >
                  Create Bot
                </button>
              </div>
            </>
          )}
        </div>

        <div className="relative hidden w-[620px] shrink-0 flex-col items-center justify-center border-l border-line bg-[#0b0714] p-8 lg:flex">
          <button
            type="button"
            onClick={() => {
              setColor(COLORS[Math.floor(Math.random() * COLORS.length)]);
              setBackground(BACKGROUNDS[Math.floor(Math.random() * BACKGROUNDS.length)]);
              setOutfit(OUTFITS[Math.floor(Math.random() * OUTFITS.length)].label);
            }}
            className="absolute bottom-14 right-5 flex h-9 items-center gap-2 rounded-full border border-line bg-elevated px-3 text-[12px] text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden />
            Surprise me
          </button>
          <BotAvatar
            color={color}
            background={background}
            outfit={outfit}
            className="h-[380px] w-[320px] rounded-2xl"
          />
          <p className="mt-4 text-[18px] font-semibold text-ink">
            {step === 1 ? "Your custom Bot" : "Name your Bot"}
          </p>
          {step === 1 ? (
            <p className="mt-1 max-w-[260px] text-center text-[13px] leading-relaxed text-ink-dim">
              Start blank. Tell Fred the job in chat and it sets itself up.
            </p>
          ) : (
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Type a name"
              className="mt-3 h-11 w-[300px] rounded-lg border border-accent/60 bg-surface px-4 text-center text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-accent"
            />
          )}
          <span className="absolute bottom-5 right-5 flex items-center gap-1.5 text-[11px] text-ink-faint">
            <Sparkles className="h-3 w-3" aria-hidden />
            Local demo bot
          </span>
        </div>
      </div>
    </div>
  );
}

export default CreateBotWizard;
