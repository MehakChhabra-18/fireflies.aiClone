import Link from "next/link";

import { LandingLogo } from "@/components/landing/LandingLogo";

const columns = [
  {
    title: "Product",
    links: [
      { label: "AI Notetaker", href: "/home" },
      { label: "Meetings", href: "/meetings" },
      { label: "AskFred", href: "/askfred" },
      { label: "Integrations", href: "/integrations" },
    ],
  },
  {
    title: "Workspace",
    links: [
      { label: "Home", href: "/home" },
      { label: "Tasks", href: "/tasks" },
      { label: "Notebook", href: "/notebook" },
      { label: "Settings", href: "/settings" },
    ],
  },
];

export function LandingFooter() {
  return (
    <footer className="bg-[#0d0826] px-6 py-14 text-white/60 lg:px-12">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-sm">
            <Link href="/" className="flex w-fit items-center gap-2.5">
              <LandingLogo size={28} />
              <span className="text-[17px] font-medium text-white">fireflies.ai</span>
            </Link>
            <p className="mt-4 text-[13px] leading-relaxed">
              FireFlies AI Clone turns conversations into searchable notes, action items and
              summaries.
            </p>
            <Link
              href="/home"
              className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#7c3aed] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#6d28d9]"
            >
              Get Started
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-12">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="text-[13px] font-medium text-white">{column.title}</p>
                <ul className="mt-3 space-y-2 text-[13px]">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="transition-colors hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-[12px] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 FireFlies AI Clone. Built as a Fireflies-style clone for the assignment.</p>
          <p>Notes, action items and summaries are generated from your own meetings.</p>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
