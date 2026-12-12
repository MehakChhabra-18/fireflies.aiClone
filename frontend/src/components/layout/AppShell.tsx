"use client";

import { useState, type ReactNode } from "react";

import { Sidebar } from "@/components/sidebar/Sidebar";
import { TopBar } from "@/components/layout/TopBar";

/**
 * Application chrome shared by every route: product rail + workspace column,
 * a floating top bar and a scrollable content region.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-base">
      <Sidebar open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenNav={() => setMobileNavOpen(true)} />
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</main>
      </div>
    </div>
  );
}

export default AppShell;
