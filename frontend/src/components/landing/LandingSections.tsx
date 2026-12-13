import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUp,
  BarChart3,
  Check,
  CheckCircle2,
  Database,
  EyeOff,
  Globe2,
  Lightbulb,
  Lock,
  MessageCircle,
  Mic,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { AwardBadges } from "@/components/landing/AwardBadges";
import { FeatureCarousel } from "@/components/landing/FeatureCarousel";
import { IntegrationGrid } from "@/components/landing/IntegrationGrid";
import { AlexSageMockup, IntroCallMockup } from "@/components/landing/LandingMockups";
import { cn } from "@/lib/cn";

function GetStartedButton({
  className,
  label = "Get Started For Free",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <Link
      href="/home"
      className={cn(
        "inline-flex h-[52px] items-center justify-center gap-2 rounded-[8px] bg-[#7047F5] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#5c35e0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7047F5] focus-visible:ring-offset-2",
        className,
      )}
    >
      {label}
      <ArrowRight className="h-4 w-4" aria-hidden />
    </Link>
  );
}

function SectionHeading({
  id,
  children,
  className,
  tone = "dark",
}: {
  id: string;
  children: ReactNode;
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <h2
      id={id}
      className={cn(
        "text-center text-[32px] font-semibold leading-[1.14] tracking-[-0.025em] sm:text-[38px] lg:text-[44px]",
        tone === "dark" ? "text-[#111827]" : "text-white",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export function LogoStrip() {
  return (
    <section aria-label="Companies using Fireflies" className="bg-[#10072D] px-6 py-14 text-white">
      <div className="mx-auto max-w-[1100px] text-center">
        <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-white/55 sm:text-[13px]">
          Used across 1 million+ companies
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-7 text-white/45 sm:gap-x-16">
          <span className="text-[22px] font-semibold tracking-[0.16em] sm:text-[26px]">COMPASS</span>
          <span className="flex items-center gap-2 text-[22px] font-semibold sm:text-[24px]">
            <span className="inline-block h-6 w-6 rounded-full border-[3px] border-current" aria-hidden />
            Expedia
          </span>
          <Image
            src="/landing/logos/nike.svg"
            alt="Nike"
            width={56}
            height={20}
            unoptimized
            className="h-5 w-auto opacity-80"
          />
          <Image
            src="/landing/logos/delta.svg"
            alt="Delta"
            width={72}
            height={20}
            unoptimized
            className="h-5 w-auto opacity-80"
          />
        </div>
      </div>
    </section>
  );
}

export function TranscribedSection() {
  return (
    <section aria-labelledby="transcribed-heading" className="bg-white px-6 py-24 sm:py-28">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <h2
            id="transcribed-heading"
            className="max-w-[820px] text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#111827] sm:text-[40px] lg:text-[44px]"
          >
            Meetings <span className="text-[#7047F5]">Transcribed, Summarized</span> &amp;{" "}
            <span className="text-[#7047F5]">Shared</span> Automatically
          </h2>
          <GetStartedButton className="shrink-0" />
        </div>
        <p className="mt-6 max-w-[760px] text-[17px] leading-relaxed text-[#536078] sm:text-[18px]">
          No more messy notes, forgotten tasks or wasted time. Just better, actionable meetings.
        </p>
      </div>
    </section>
  );
}

const rememberBullets = [
  "Generate tailored notes and summaries with takeaways, action items, and key decisions on mobile or web.",
  "Auto-draft personalized follow-up emails with key points and next steps right after every call.",
  "Instantly find key moments, quotes, speakers, and timestamps from your past meetings.",
];

export function SmarterMeetingsSection() {
  return (
    <section aria-labelledby="smarter-heading" className="bg-white px-6 pb-24 sm:pb-28">
      <div className="mx-auto max-w-[1240px]">
        <SectionHeading id="smarter-heading">
          <span className="text-[#7047F5]">Smarter Meetings</span> Start Here
        </SectionHeading>
        <div className="mt-14 sm:mt-16">
          <IntroCallMockup />
        </div>

        <div className="mt-20 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
          <div className="rounded-[24px] bg-[#effcf6] p-5 sm:p-10">
            <AlexSageMockup />
          </div>
          <div>
            <h2 className="text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#111827] sm:text-[38px]">
              <span className="text-[#7047F5]">Remember Every Detail</span> From Your Meetings
            </h2>
            <ul className="mt-8 space-y-6">
              {rememberBullets.map((bullet) => (
                <li key={bullet} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#1f9d76]" aria-hidden />
                  <span className="text-[16px] leading-relaxed text-[#536078] sm:text-[17px]">
                    {bullet}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MoreFeaturesSection() {
  return (
    <section aria-labelledby="features-heading" className="bg-white px-6 py-24 sm:py-28">
      <div className="mx-auto max-w-[1440px]">
        <SectionHeading id="features-heading">
          And <span className="text-[#7047F5]">Many More Features</span>
        </SectionHeading>
        <p className="mx-auto mt-5 max-w-[620px] text-center text-[17px] leading-relaxed text-[#536078] sm:text-[18px]">
          Extract specific meeting knowledge with powerful AI Apps.
        </p>
        <FeatureCarousel />
      </div>
    </section>
  );
}

const metrics = [
  { value: "50%", label: "More Accurate CRM Data" },
  { value: "3x", label: "Faster Insights" },
  { value: "10+", label: "Hours Saved Per Week" },
  { value: "25%", label: "Increase in Productivity" },
];

export function OutcomesSection() {
  return (
    <section
      aria-labelledby="outcomes-heading"
      className="bg-[#10072D] px-6 py-24 text-white sm:py-28"
    >
      <div className="mx-auto max-w-[1240px]">
        <h2
          id="outcomes-heading"
          className="mx-auto max-w-[900px] text-center text-[32px] font-semibold leading-[1.18] tracking-[-0.02em] sm:text-[40px] lg:text-[44px]"
        >
          What It Feels Like To Use *Fireflies* AI Meeting NoteTaker
        </h2>
        <div className="mt-16 grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="text-center">
              <p className="text-[40px] font-semibold leading-none tracking-[-0.02em] sm:text-[46px]">
                {metric.value}{" "}
                <span className="text-[#28D7B5]" aria-hidden>
                  ↑
                </span>
              </p>
              <p className="mt-4 text-[15px] text-white/65 sm:text-[16px]">{metric.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function IntegrationsSection() {
  return (
    <section
      aria-labelledby="integrations-heading"
      className="bg-[#101010] px-6 py-24 text-white sm:py-28"
    >
      <div className="mx-auto max-w-[1120px] text-center">
        <h2
          id="integrations-heading"
          className="mx-auto max-w-[900px] text-[32px] font-semibold leading-[1.16] tracking-[-0.02em] sm:text-[40px] lg:text-[44px]"
        >
          Seamless Integration With The Tools You Already Use
        </h2>
        <p className="mx-auto mt-6 max-w-[760px] text-[16px] leading-relaxed text-white/60 sm:text-[17px]">
          With 60+ integrations—including CRMs, ATS, Slack, Zapier, and custom APIs—Fireflies
          seamlessly fits into your workflow.
        </p>
        <GetStartedButton className="mt-9" />

        <div className="mt-14 rounded-[20px] border border-white/10 bg-[#0b0b0b] p-6 text-left sm:p-9">
          <p className="text-[18px] font-semibold text-white">60+ Integrations</p>
          <p className="mt-1 text-[14px] text-white/55">
            CRMs, ATS, Slack, Zapier, and custom APIs.
          </p>
          <div className="mt-6">
            <IntegrationGrid />
          </div>
        </div>
      </div>
    </section>
  );
}

export function AdoptionSection() {
  return (
    <section aria-labelledby="adoption-heading" className="bg-white px-6 py-24 sm:py-28">
      <div className="mx-auto max-w-[1120px] text-center">
        <h2
          id="adoption-heading"
          className="mx-auto max-w-[980px] text-[32px] font-semibold leading-[1.18] tracking-[-0.025em] text-[#111827] sm:text-[40px] lg:text-[44px]"
        >
          <span className="text-[#7047F5]">Join 500,000+</span> Companies{" "}
          <span className="text-[#7047F5]">Automating</span> Meetings{" "}
          <span className="text-[#7047F5]">With Fireflies</span>
        </h2>
        <p className="mt-6 text-[16px] text-[#536078] sm:text-[17px]">
          Fireflies Has Been Named Among the Best Software Product - 2025
        </p>
        <AwardBadges />
      </div>
    </section>
  );
}

const TESTIMONIAL = {
  name: "Lee McMahon, Co Founder @ Clara",
  quote:
    "Fireflies cuts down on additional calls with customers, letting us focus directly on solutions. Fireflies cuts down on calls with customers, letting us focus on solutions.",
};

function TestimonialCard({ faded = false }: { faded?: boolean }) {
  return (
    <article
      aria-hidden={faded || undefined}
      className={cn(
        "flex w-full min-w-0 max-w-[440px] shrink-0 snap-center flex-col rounded-[16px] bg-[#f7f8fa] p-6 sm:min-w-[420px] sm:p-7",
        faded && "opacity-45",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#d9d0ff] text-[13px] font-semibold text-[#4c1d95]"
          aria-hidden
        >
          LM
        </span>
        <p className="text-[15px] font-semibold text-[#111827]">{TESTIMONIAL.name}</p>
      </div>
      <p className="mt-5 text-[16px] leading-relaxed text-[#536078]">“{TESTIMONIAL.quote}”</p>
    </article>
  );
}

export function TestimonialsSection() {
  return (
    <section aria-labelledby="testimonials-heading" className="bg-white px-6 py-24 sm:py-28">
      <div className="mx-auto max-w-[1240px]">
        <SectionHeading id="testimonials-heading">
          Loved By Teams Who Run On Fireflies
        </SectionHeading>
        <p className="mx-auto mt-5 max-w-[620px] text-center text-[17px] text-[#536078] sm:text-[18px]">
          Real results from teams that run on Fireflies every day.
        </p>
        {/* The reference shows the same supplied testimonial repeated across the
            clipped track; the outer copies are decorative and hidden from AT. */}
        <div
          className="mt-14 -mx-6 flex snap-x snap-mandatory justify-center gap-6 overflow-x-auto px-6 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Customer testimonials"
        >
          <div className="hidden sm:block">
            <TestimonialCard faded />
          </div>
          <TestimonialCard />
          <div className="hidden sm:block">
            <TestimonialCard faded />
          </div>
        </div>
      </div>
    </section>
  );
}

interface RoleItem {
  icon: LucideIcon;
  title: string;
  description: string;
  accent?: boolean;
}

const roles: RoleItem[] = [
  {
    icon: BarChart3,
    title: "Sales",
    description: "Close more deals by automating every sales call and follow-up.",
  },
  {
    icon: CheckCircle2,
    title: "HR",
    description:
      "Automate meeting notes and transcripts for faster, smarter recruiting workflows.",
  },
  {
    icon: Sparkles,
    title: "Marketing",
    description: "Capture customer voice and turn every call into content gold.",
    accent: true,
  },
  {
    icon: MessageCircle,
    title: "User Research",
    description: "Automate user interviews and uncover insights for product decisions.",
  },
  {
    icon: Mic,
    title: "Media & Podcasting",
    description: "Auto-generate podcast transcripts, show notes, and shareable soundbites.",
  },
  {
    icon: Check,
    title: "Engineering",
    description: "Auto-capture notes for standups, sprint planning, and code reviews.",
  },
  {
    icon: ArrowUp,
    title: "Healthcare",
    description: "Automate clinical notes, reduce admin time, and stay compliant.",
  },
  {
    icon: BarChart3,
    title: "Finance",
    description:
      "Turn client meetings into compliant, actionable, audit-ready financial records.",
  },
  {
    icon: ArrowRight,
    title: "Real Estate",
    description: "Automate client meeting notes and capture property discussions.",
  },
];

export function RolesSection() {
  return (
    <section aria-labelledby="roles-heading" className="bg-white px-6 py-24 sm:py-28">
      <div className="mx-auto max-w-[1240px]">
        <SectionHeading id="roles-heading">
          Built For <span className="text-[#7047F5]">Every Role</span>
        </SectionHeading>
        <p className="mx-auto mt-5 max-w-[860px] text-center text-[16px] leading-relaxed text-[#536078] sm:text-[18px]">
          Discover how Fireflies fits your unique needs — get tailored solutions, workflows, and
          insights built just for your team.
        </p>
        <div className="mt-16 grid grid-cols-1 gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <div key={role.title}>
              <role.icon
                className={cn("h-6 w-6", role.accent ? "text-[#28D7B5]" : "text-[#111827]")}
                strokeWidth={1.7}
                aria-hidden
              />
              <h3 className="mt-5 text-[20px] font-semibold text-[#111827]">{role.title}</h3>
              <p className="mt-2 max-w-[340px] text-[16px] leading-relaxed text-[#536078]">
                {role.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

interface SecurityItem {
  icon: LucideIcon;
  tile: string;
  title: string;
  description: string;
}

const securityItems: SecurityItem[] = [
  {
    icon: ShieldCheck,
    tile: "bg-[#2f80ed] text-white",
    title: "SOC 2 Type II",
    description:
      "Fireflies follows industry standards for data security, privacy, and confidentiality.",
  },
  {
    icon: Lightbulb,
    tile: "bg-[#efe9ff] text-[#7047F5]",
    title: "ISO 42001",
    description:
      "Certified to the international standard for governing and managing AI responsibly.",
  },
  {
    icon: Stethoscope,
    tile: "bg-[#0b2a5b] text-white",
    title: "HIPAA & FERPA",
    description:
      "BAA for healthcare and DSA for education, available on Enterprise with Private Storage.",
  },
  {
    icon: EyeOff,
    tile: "bg-[#d9fbe8] text-[#0f9d6e]",
    title: "Zero Data Retention",
    description:
      "Fireflies does not use your meeting data to train AI models, and our AI vendors are contractually barred from training on it.",
  },
  {
    icon: Database,
    tile: "bg-[#f6e6ff] text-[#a855f7]",
    title: "Private Storage",
    description: "Dedicated cloud storage for your organization’s data.",
  },
  {
    icon: Globe2,
    tile: "bg-[#2f6fed] text-white",
    title: "GDPR & Data Ownership",
    description:
      "Customers keep full ownership of their data, explicitly stated in our Terms of Service.",
  },
];

export function SecuritySection() {
  return (
    <section aria-labelledby="security-heading" className="bg-[#f7f8fa] px-6 py-24 sm:py-28">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2
              id="security-heading"
              className="flex flex-wrap items-center gap-3 text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#111827] sm:text-[40px] lg:text-[44px]"
            >
              Enterprise-Grade <span className="text-[#7047F5]">Security</span>
              <Lock className="h-7 w-7 text-[#28D7B5]" aria-hidden />
            </h2>
            <p className="mt-5 max-w-[760px] text-[16px] leading-relaxed text-[#536078] sm:text-[18px]">
              Fireflies is the preferred platform for CIOs across the Fortune 500, offering robust
              admin controls and stringent security protocols.
            </p>
          </div>
          <GetStartedButton label="Get Started" className="shrink-0" />
        </div>

        <div className="mt-14 grid grid-cols-1 gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {securityItems.map((item) => (
            <div key={item.title}>
              <span
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-[12px]",
                  item.tile,
                )}
              >
                <item.icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-[18px] font-semibold text-[#111827]">{item.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#536078]">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const STARS = Array.from({ length: 46 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 100}%`,
  size: index % 6 === 0 ? 2.5 : 1.5,
  opacity: 0.2 + ((index * 13) % 55) / 100,
}));

export function FinalCtaSection() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden px-6 py-28 text-center text-white sm:py-36"
      style={{
        background:
          "linear-gradient(110deg, #090520 0%, #120a2e 42%, #3a2f52 72%, #7d7388 100%)",
      }}
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {STARS.map((star, index) => (
          <span
            key={index}
            className="absolute rounded-full bg-white"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
            }}
          />
        ))}
      </div>
      <div className="relative mx-auto max-w-[900px]">
        <h2
          id="final-cta-heading"
          className="text-[32px] font-semibold leading-[1.16] tracking-[-0.025em] sm:text-[40px] lg:text-[46px]"
        >
          Unlock The Knowledge Buried Inside Your Conversations
        </h2>
        <GetStartedButton className="mt-10" />
      </div>
    </section>
  );
}
