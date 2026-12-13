import { Lock, Star } from "lucide-react";
import Link from "next/link";

import { LandingAssistant } from "@/components/landing/LandingAssistant";
import { LandingHeader } from "@/components/landing/LandingHeader";
import {
  AdoptionSection,
  FinalCtaSection,
  IntegrationsSection,
  LogoStrip,
  MoreFeaturesSection,
  OutcomesSection,
  RolesSection,
  SecuritySection,
  SmarterMeetingsSection,
  TestimonialsSection,
  TranscribedSection,
} from "@/components/landing/LandingSections";

function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-x-clip bg-[#10082D] text-white"
    >
      <div className="mx-auto flex min-h-[calc(100dvh-83px)] w-full max-w-[1390px] flex-col px-6 sm:px-8 lg:px-12">
        <div className="flex flex-1 items-center pt-[35px]">
          <div className="grid w-full grid-cols-1 gap-16 xl:grid-cols-[minmax(0,1fr)_718px] xl:gap-0">
            <div className="flex flex-col justify-center xl:mt-5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[14px] text-white/85">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF492C] text-[8px] font-bold text-white">
                  G2
                </span>
                <span>Rated 4.8 / 5</span>
                <span className="flex items-center gap-0.5" aria-label="4.5 out of 5 stars">
                  {[0, 1, 2, 3].map((index) => (
                    <Star
                      key={index}
                      className="h-4 w-4 fill-[#FF9900] text-[#FF9900]"
                      aria-hidden
                    />
                  ))}
                  <Star className="h-4 w-4 fill-[#7a4a1f] text-[#7a4a1f]" aria-hidden />
                </span>
                <span className="flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-[#37D9E8]" aria-hidden /> GDPR, SOC2, More
                </span>
              </div>

              <h1
                id="hero-heading"
                className="mt-[34px] text-[44px] font-normal leading-[1.05] tracking-[-0.03em] sm:text-[52px] lg:text-[60px]"
              >
                <span className="text-[#B9A9FF]">Fireflies AI</span>
                <br />
                NoteTaker
              </h1>

              <p className="mt-[52px] max-w-[550px] text-[19px] leading-[1.45] text-[#E3E0EF]">
                Fireflies AI turns conversations into searchable meeting notes, action items, and
                summaries.
              </p>

              <Link
                href="/home"
                className="mt-[62px] flex h-[50px] w-[193px] items-center justify-center rounded-[6px] bg-[#7047F5] text-[15px] font-semibold text-white transition-colors hover:bg-[#5c35e0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#10082D]"
              >
                Get Started For Free
              </Link>
            </div>

            <div className="flex w-full justify-center xl:justify-start">
              {/* The supplied composition is one complete PNG; keep it unmodified and never upscale it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/landing/hero-complete.png"
                alt="Fireflies AI meeting assistant visual with a headset-wearing person, feature cards, and an AI prompt bar"
                width={718}
                height={652}
                fetchPriority="high"
                className="block h-auto w-full max-w-[718px] object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-white text-[#111827]">
      <LandingHeader />
      <main>
        <Hero />
        <LogoStrip />
        <TranscribedSection />
        <SmarterMeetingsSection />
        <MoreFeaturesSection />
        <OutcomesSection />
        <IntegrationsSection />
        <AdoptionSection />
        <TestimonialsSection />
        <RolesSection />
        <SecuritySection />
        <FinalCtaSection />
      </main>
      <footer className="bg-[#0b0620] px-6 py-10 text-center text-white/60">
        <p className="mx-auto max-w-[760px] text-[13px] leading-relaxed">
          <span className="font-semibold text-white">FireFlies AI Clone</span> is an independent,
          full-stack demo inspired by Fireflies.ai. It is not affiliated with Fireflies.ai.
        </p>
        <p className="mt-2 text-[12px]">
          Built with Next.js, FastAPI and Gemini, with a Groq fallback.
        </p>
      </footer>
      <LandingAssistant />
    </div>
  );
}

export default LandingPage;
