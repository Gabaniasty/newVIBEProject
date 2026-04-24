import type { ReactNode } from "react";
import Sidebar from "./sidebar";
import StatsPanel from "./stats-panel";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0a0f]">
      <Sidebar />
      <main className="flex-1 overflow-y-auto scroll-thin min-w-0">
        {children}
      </main>
      <StatsPanel />
    </div>
  );
}
