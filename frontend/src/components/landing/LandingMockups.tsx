import {
  ArrowUp,
  Bot,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  List,
  ListChecks,
  Play,
  Plus,
  Search,
  Sparkles,
  SlidersHorizontal,
  AudioLines,
} from "lucide-react";
import Image from "next/image";

/** Static product illustrations used by the marketing page. */

export function IntroCallMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[1080px]">
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[0_35px_90px_-35px_rgba(24,24,27,0.45)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-[18px] font-semibold text-zinc-900">Intro Call – Acme</h3>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-zinc-500">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-zinc-800 text-[8px] font-semibold text-white">
                SW
              </span>
              Sarah Watts, +3 · Mar 15, 11:30 AM
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-zinc-100 pb-3 text-[11px]">
          <span className="flex items-center gap-1 rounded-md border border-zinc-200 px-2 py-1 text-zinc-600">
            Sales Intro <ChevronDown className="h-3 w-3" aria-hidden />
          </span>
          <span className="rounded-md border border-zinc-200 px-2 py-1 text-zinc-500">
            Customize
          </span>
          <div className="ml-auto flex items-center gap-3 text-zinc-500">
            <span className="flex items-center gap-1">
              <Plus className="h-3 w-3" aria-hidden /> AI Apps
            </span>
            <Copy className="h-3.5 w-3.5" aria-hidden />
          </div>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_280px]">
          <div>
            <p className="text-[11px] font-semibold text-zinc-700">Overview</p>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
              The kickoff call served as an introduction between Fireflies and Acme Inc. They aim to
              use Fireflies primarily to streamline internal communications, automate sales call
              follow-ups, and improve meeting workflows.
            </p>

            <p className="mt-5 text-[11px] font-semibold text-zinc-700">Notes</p>
            <div className="mt-2 space-y-2 text-[11px] text-zinc-500">
              <p className="flex items-center gap-1 text-zinc-600">
                <Sparkles className="h-3 w-3 text-purple-500" aria-hidden />
                Requirements: 00:00 - 10:12
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Acme wants their sales team more present during calls.</li>
                <li>They want to automate data entry in HubSpot CRM.</li>
                <li className="text-zinc-300">…</li>
              </ul>
              <p className="flex items-center gap-1 pt-1 text-zinc-600">
                <Sparkles className="h-3 w-3 text-purple-500" aria-hidden />
                Goals: 10:15 - 20:43
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_16px_40px_-24px_rgba(24,24,27,0.5)]">
            <p className="text-[11px] font-semibold text-zinc-700">Action Items</p>
            <div className="mt-3 space-y-3 text-[10px]">
              <label className="flex gap-2">
                <span className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border border-zinc-300" />
                <span>
                  <span className="text-zinc-600">
                    Ensure Accessibility and Inclusivity Compliance.
                  </span>
                  <span className="mt-1 block text-zinc-400">
                    Janice{" "}
                    <span className="ml-1 rounded bg-zinc-800 px-1 text-[7px] text-white">J</span>
                  </span>
                </span>
              </label>
              <label className="flex gap-2">
                <span className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border border-zinc-300" />
                <span>
                  <span className="text-zinc-600">
                    Check with PMs about pipeline options for HubSpot.
                  </span>
                  <span className="mt-1 block text-zinc-400">
                    Keith{" "}
                    <span className="ml-1 rounded bg-teal-500 px-1 text-[7px] text-white">K</span>
                  </span>
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AlexSageMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[0_35px_90px_-35px_rgba(24,24,27,0.4)] sm:p-6">
        <div className="flex items-center gap-2 text-[12px] text-zinc-600">
          <CalendarDays className="h-3.5 w-3.5 text-purple-600" aria-hidden />
          Alex &lt;&gt; Sage
        </div>

        <div className="relative mt-4">
          <Image
            src="/landing/video-call.jpg"
            alt="Alex Cooper on a video call"
            width={640}
            height={360}
            className="mb-4 aspect-video w-full rounded-lg object-cover object-[50%_18%] lg:hidden"
          />
          <div className="absolute -right-4 -top-16 hidden w-[210px] overflow-hidden rounded-lg border-2 border-blue-500 shadow-lg lg:block">
            <div className="relative aspect-video w-full">
              <Image
                src="/landing/video-call.jpg"
                alt="Alex Cooper on a video call"
                fill
                sizes="210px"
                className="object-cover object-[50%_18%]"
              />
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/55 px-2 py-1 text-[9px] text-white">
              <span>Alex Cooper</span>
              <AudioLines className="h-3 w-3" aria-hidden />
            </div>
          </div>

          <p className="text-[11px] font-semibold text-zinc-700">Summary</p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
            The aim is to streamline their marketing workflows and …
          </p>
          <div className="mt-3 h-2 w-full rounded bg-gradient-to-r from-emerald-100 via-purple-100 to-transparent" />

          <p className="mt-5 flex items-center gap-1 text-[11px] font-semibold text-zinc-700">
            <List className="h-3 w-3" aria-hidden /> Notes
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[11px] text-zinc-500">
            <li>Use Case: Automate campaign tracking across multiple platforms.</li>
            <li>Pain Point: Lack of real-time updates slows decision-making.</li>
          </ul>

          <p className="mt-5 flex items-center gap-1 text-[11px] font-semibold text-zinc-700">
            <Check className="h-3 w-3" aria-hidden /> Action items
          </p>
          <label className="mt-2 flex items-center gap-2 text-[11px] text-zinc-500">
            <span className="h-3.5 w-3.5 rounded border border-zinc-300" />
            Send customized pricing options
          </label>
          <div className="mt-2 h-2 w-2/3 rounded bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}

export function AIAppsMockup() {
  return (
    <div className="mt-8 overflow-hidden rounded-t-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between text-[9px] text-zinc-400">
        <span>9:30</span>
        <span className="flex items-center gap-1">
          <SlidersHorizontal className="h-3 w-3" aria-hidden /> ••
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between text-[10px]">
        <span className="flex items-center gap-1 font-semibold text-zinc-700">
          ← AI Apps
        </span>
        <span className="flex items-center gap-1 text-purple-600">
          <Plus className="h-3 w-3" aria-hidden /> New
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[8px]">
        {["All", "Sales", "HR", "Product", "Marketing"].map((item) => (
          <span
            key={item}
            className={
              item === "All"
                ? "rounded border border-purple-300 bg-purple-50 px-2 py-0.5 text-purple-600"
                : "rounded border border-zinc-200 px-2 py-0.5 text-zinc-500"
            }
          >
            {item}
          </span>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        <div className="flex items-start gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-purple-100">
            <Sparkles className="h-3.5 w-3.5 text-purple-500" aria-hidden />
          </span>
          <div>
            <p className="text-[10px] font-medium text-zinc-700">Product Launch Planning</p>
            <p className="text-[9px] text-zinc-400">Product launch plan based on the next steps</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-pink-100">
            <Sparkles className="h-3.5 w-3.5 text-pink-500" aria-hidden />
          </span>
          <div>
            <p className="text-[10px] font-medium text-zinc-700">Campaign Performance Review</p>
            <p className="text-[9px] text-zinc-400">Extract key metrics from campaign reviews.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MeetingSearchMockup() {
  return (
    <div className="mt-8 overflow-hidden rounded-t-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 rounded-md border border-zinc-200 px-2 py-1.5 text-[10px] text-zinc-400">
        <Search className="h-3 w-3" aria-hidden /> Design
      </div>
      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-emerald-100 text-[8px] font-semibold text-emerald-600">
            M
          </span>
          <div>
            <p className="text-[10px] font-medium text-zinc-700">
              Design Team Sync{" "}
              <span className="ml-1 text-[8px] font-normal text-zinc-400">14 matches</span>
            </p>
            <p className="text-[8px] text-zinc-400">Matt · May 15</p>
          </div>
        </div>
        <p className="text-[9px] italic leading-relaxed text-zinc-500">
          “…So you look for this design sync meeting in this particular…”
        </p>
        <p className="text-[9px] italic leading-relaxed text-zinc-500">
          “…for let&apos;s say design team and their tasks…”
        </p>
        <div className="flex items-center gap-2 pt-1">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-zinc-200 text-[8px] font-semibold text-zinc-600">
            R
          </span>
          <p className="text-[10px] font-medium text-zinc-700">Roadmap Planning</p>
        </div>
        <div className="h-2 w-2/3 rounded bg-zinc-100" />
      </div>
    </div>
  );
}

export function AskFredMockup() {
  return (
    <div className="mt-8 overflow-hidden rounded-t-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between text-[10px]">
        <span className="flex items-center gap-1 font-medium text-zinc-700">
          <Bot className="h-3.5 w-3.5 text-purple-500" aria-hidden /> AskFred
        </span>
        <span className="text-[8px] text-zinc-400">GPT-4o</span>
      </div>
      <div className="mt-4 space-y-3">
        <div className="flex gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-zinc-800 text-[8px] text-white">
            Y
          </span>
          <p className="text-[9px] leading-relaxed text-zinc-600">
            What did Sam say about the updated pricing for Facebook ads?
          </p>
        </div>
        <div className="flex gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-purple-100 text-purple-600">
            <Bot className="h-3 w-3" aria-hidden />
          </span>
          <p className="text-[9px] leading-relaxed text-zinc-600">
            Sam said, new Facebook ad pricing is more competitive, but CPC has slightly increased.
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-zinc-200 px-2 py-1.5 text-[9px] text-zinc-400">
        <Sparkles className="h-3 w-3 text-emerald-500" aria-hidden />
        Ask anything…
        <span className="ml-auto flex h-5 w-5 items-center justify-center rounded bg-purple-600 text-white">
          <ArrowUp className="h-3 w-3" aria-hidden />
        </span>
      </div>
    </div>
  );
}

export function TrackTopicsMockup() {
  return (
    <div className="mt-8 overflow-hidden rounded-t-2xl border border-black/5 bg-white p-4 shadow-sm">
      <p className="text-[11px] font-medium text-zinc-700">Transcript</p>
      <div className="mt-3 flex items-center gap-2 rounded-md bg-zinc-50 px-2 py-1.5 text-[10px] text-zinc-400">
        <Search className="h-3 w-3" aria-hidden /> Search
      </div>
      <div className="relative mt-4 space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-rose-200 text-[8px] font-semibold text-rose-700">
              C
            </span>
            <span className="font-medium text-zinc-700">Cate</span>
            <ChevronDown className="h-3 w-3 text-zinc-400" aria-hidden />
            <span className="text-zinc-300">·</span>
            <span className="text-[#7047F5] underline decoration-dotted">00:53</span>
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-600">
            There&apos;s some concern about onboarding—
            <mark className="bg-amber-100 px-0.5 text-zinc-700">
              feel it&apos;s not intuitive enough.
            </mark>
          </p>
          <span className="mt-1 inline-block h-3 w-2 rounded-sm bg-[#28D7B5]" aria-hidden />
        </div>
        <div>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-orange-200 text-[8px] font-semibold text-orange-700">
              R
            </span>
            <span className="font-medium text-zinc-700">Rohan</span>
            <ChevronDown className="h-3 w-3 text-zinc-400" aria-hidden />
            <span className="text-zinc-300">·</span>
            <span className="text-[#7047F5] underline decoration-dotted">01:24</span>
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-600">
            Noted. We&apos;ll pass that to product. On the front—how are we doing with capacity
            bottlenecks?
          </p>
        </div>
        <div className="absolute -right-1 top-1 w-[118px] rounded-lg border border-zinc-200 bg-white p-1 text-[9px] shadow-lg">
          {[
            { label: "Seats", count: 2, active: false },
            { label: "Feedback", count: 4, active: true },
            { label: "Timeline", count: 6, active: false },
          ].map((tag) => (
            <div
              key={tag.label}
              className={
                tag.active
                  ? "flex items-center justify-between rounded-md border border-purple-300 bg-purple-50 px-2 py-1 text-purple-600"
                  : "flex items-center justify-between rounded-md px-2 py-1 text-zinc-500"
              }
            >
              <span className="flex items-center gap-1">
                {tag.active ? (
                  <Check className="h-2.5 w-2.5" aria-hidden />
                ) : (
                  <span aria-hidden>#</span>
                )}
                {tag.label}
              </span>
              <span className="text-zinc-400">{tag.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AISummariesMockup() {
  return (
    <div className="mt-8 overflow-hidden rounded-t-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-700">
        <CalendarDays className="h-4 w-4 text-purple-600" aria-hidden /> Design Session
      </div>
      <p className="mt-4 text-[9px] font-semibold text-zinc-700">Summary</p>
      <p className="mt-1 text-[9px] leading-relaxed text-zinc-500">
        Focused on enhancing the Notepad and custom…
      </p>
      <div className="mt-2 h-2 w-full rounded bg-gradient-to-r from-emerald-100 via-purple-100 to-transparent" />
      <p className="mt-4 flex items-center gap-1 text-[9px] font-semibold text-zinc-700">
        <ListChecks className="h-3 w-3" aria-hidden /> Notes
      </p>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-[9px] leading-relaxed text-zinc-500">
        <li>
          <span className="bg-pink-100 px-0.5">UX Optimization:</span> Focus on viewing a notes.
        </li>
        <li>
          <span className="bg-purple-100 px-0.5">UI Simplification:</span> Change template simple
          dropdown.
        </li>
      </ul>
      <div className="mt-3 flex items-center gap-1 text-[8px] text-zinc-400">
        <Play className="h-2.5 w-2.5" aria-hidden /> Meeting recording · 24:18
      </div>
    </div>
  );
}
