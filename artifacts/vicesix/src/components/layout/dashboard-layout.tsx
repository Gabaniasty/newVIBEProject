import type { ReactNode } from "react";
import Sidebar from "./sidebar";
import StatsPanel from "./stats-panel";
import TopBar from "./top-bar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#0b0d12]">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto scroll-thin min-w-0">{children}</main>
        <StatsPanel />
      </div>
    </div>
  );
}
