"use client";

import { Suspense, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { Sidebar } from "@/components/sidebar/Sidebar";
import { TopBar } from "@/components/layout/TopBar";

/**
 * Application chrome shared by every route: product rail + workspace column,
 * a floating top bar and a scrollable content region. The public landing page
 * at `/` renders without the application chrome.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();

  if (pathname === "/") return <>{children}</>;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-base">
      <Suspense
        fallback={<div className="hidden h-full w-[357px] shrink-0 bg-surface min-[900px]:block" />}
      >
        <Sidebar open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      </Suspense>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <TopBar onOpenNav={() => setMobileNavOpen(true)} />
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</main>
      </div>
    </div>
  );
}

export default AppShell;
