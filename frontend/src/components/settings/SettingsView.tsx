"use client";

import { Check, Laptop, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/common/Badge";
import { CURRENT_USER } from "@/lib/constants";
import { cn } from "@/lib/cn";

type ThemeChoice = "dark" | "light" | "system";

const STORAGE_KEY = "fireflies-theme";

const OPTIONS: { id: ThemeChoice; label: string; description: string; icon: typeof Sun }[] = [
  { id: "dark", label: "Dark", description: "Charcoal surfaces and purple accents", icon: Moon },
  { id: "light", label: "Light", description: "Bright surfaces for daylight work", icon: Sun },
  { id: "system", label: "System", description: "Follow your operating system", icon: Laptop },
];

function resolve(choice: ThemeChoice): "dark" | "light" {
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/** Settings route: working theme control plus honest workspace information. */
export function SettingsView() {
  const [choice, setChoice] = useState<ThemeChoice>("system");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const initial: ThemeChoice =
      stored === "dark" || stored === "light" || stored === "system" ? stored : "system";
    // Deferred so the stored preference is adopted after hydration without a
    // synchronous state write inside the effect.
    const timer = window.setTimeout(() => {
      setChoice(initial);
      setMounted(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const apply = () => {
      document.documentElement.dataset.theme = resolve(choice);
    };
    apply();
    window.localStorage.setItem(STORAGE_KEY, choice);

    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [choice, mounted]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-[13px] text-ink-faint">
          Appearance and workspace information for this local demo.
        </p>
      </header>

      <section className="mt-6 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-[13px] font-semibold text-ink">Appearance</h2>
        <p className="mt-1 text-[12.5px] text-ink-faint">
          The preference is saved in this browser. System follows your OS setting.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {OPTIONS.map((option) => {
            const active = choice === option.id;
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setChoice(option.id)}
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                  active
                    ? "border-accent/50 bg-accent-soft/50"
                    : "border-line bg-elevated hover:border-line-strong",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
                    active
                      ? "border-accent/40 bg-surface text-accent-ink"
                      : "border-line bg-surface text-ink-faint",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                    {option.label}
                    {active ? <Check className="h-3.5 w-3.5 text-accent-ink" aria-hidden /> : null}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink-faint">
                    {option.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section id="workspace" className="mt-4 scroll-mt-24 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-[13px] font-semibold text-ink">Workspace</h2>
        <dl className="mt-3 grid gap-3 text-[12.5px] sm:grid-cols-2">
          <div>
            <dt className="text-ink-faint">Signed-in user</dt>
            <dd className="mt-0.5 text-ink">
              {CURRENT_USER.name} · {CURRENT_USER.email}
            </dd>
          </div>
          <div>
            <dt className="text-ink-faint">Backend</dt>
            <dd className="mt-0.5 text-ink">
              {process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-faint">Authentication</dt>
            <dd className="mt-0.5">
              <Badge tone="neutral">Not implemented (single-user demo)</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-ink-faint">Storage</dt>
            <dd className="mt-0.5 text-ink">SQLite + audio files on the backend filesystem</dd>
          </div>
        </dl>
      </section>

      <section className="mt-4 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-[13px] font-semibold text-ink">Capture and transcription</h2>
        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-faint">
          Uploaded MP3/WAV recordings are transcribed automatically with Groq Whisper and then
          summarized, with a progress/retry state on the meeting page. Large recordings are
          converted or chunked with ffmpeg. The default provider does not diarize speakers, so
          segments show “Unknown speaker”; meeting-bot capture is not part of this build.
        </p>
      </section>
    </div>
  );
}

export default SettingsView;
