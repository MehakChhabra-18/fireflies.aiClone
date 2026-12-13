"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

import {
  AIAppsMockup,
  AISummariesMockup,
  AskFredMockup,
  MeetingSearchMockup,
  TrackTopicsMockup,
} from "@/components/landing/LandingMockups";

const cards = [
  {
    title: "AI Apps",
    description:
      "Spot customer feedback, uncover specific insights, or generate follow-up emails, reports, and more with 100+ AI apps.",
    background: "bg-[#ecfdf5]",
    mockup: <AIAppsMockup />,
  },
  {
    title: "Meeting Search",
    description:
      "Remember what was discussed on calls several months ago down to the specific sentence and timestamp.",
    background: "bg-[#f5f3ff]",
    mockup: <MeetingSearchMockup />,
  },
  {
    title: "AskFred",
    description:
      "Let Fred review your meetings and come back with answers to any question you have.",
    background: "bg-[#ecfdf5]",
    mockup: <AskFredMockup />,
  },
  {
    title: "AI Summaries",
    description:
      "Get detailed notes, action items, and customized summaries instantly after every meeting.",
    background: "bg-[#fff9e9]",
    mockup: <AISummariesMockup />,
  },
  {
    title: "Track Key Topics",
    description:
      "Let Fred review your meetings and come back with answers to any question you have.",
    background: "bg-[#fff9e9]",
    mockup: <TrackTopicsMockup />,
  },
];

export function FeatureCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const first = track.firstElementChild as HTMLElement | null;
    const cardWidth = first ? first.offsetWidth + 24 : 420;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({
      left: direction * cardWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="mt-12" role="group" aria-roledescription="carousel" aria-label="More features">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((card, index) => (
          <article
            key={card.title}
            aria-label={`${index + 1} of ${cards.length}: ${card.title}`}
            className={`snap-start shrink-0 basis-[88%] overflow-hidden rounded-[16px] p-6 sm:basis-[46%] sm:p-8 lg:basis-[calc((100%-3rem)/3)] ${card.background}`}
          >
            <h3 className="text-[20px] font-semibold tracking-[-0.01em] text-[#111827]">
              {card.title}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#536078] sm:text-[16px]">
              {card.description}
            </p>
            <div className="-mb-6 sm:-mb-8">{card.mockup}</div>
          </article>
        ))}
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Previous features"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e9eaf0] bg-white text-[#77839a] transition-colors hover:border-[#cfd3de] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7047F5] focus-visible:ring-offset-2"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Next features"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e9eaf0] bg-white text-[#77839a] transition-colors hover:border-[#cfd3de] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7047F5] focus-visible:ring-offset-2"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

export default FeatureCarousel;
