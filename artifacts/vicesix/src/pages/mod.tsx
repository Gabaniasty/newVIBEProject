import { useQuery } from "@tanstack/react-query";
import { Shield } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { timeAgo } from "@/lib/utils";

export default function ModPage() {
  const { user } = useAuth();
  const canView = user?.role === "moderator" || user?.role === "admin";
  const { data, isLoading } = useQuery({
    queryKey: ["modLog"],
    queryFn: api.getModLog,
    enabled: canView,
  });

  if (!canView) {
    return (
      <DashboardLayout>
        <div className="max-w-[720px] mx-auto px-6 py-12 text-center text-white/40">
          You do not have permission to view this page.
        </div>
      </DashboardLayout>
    );
  }

  const entries = data?.entries ?? [];
  return (
    <DashboardLayout>
      <div className="max-w-[900px] mx-auto px-6 py-6">
        <header className="mb-5 flex items-center gap-3">
          <Shield className="w-5 h-5 text-[#f2b23a]" />
          <h1 className="text-[20px] font-bold text-white">Moderation Log</h1>
          <span className="text-[11px] text-white/40">{entries.length} entries</span>
        </header>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
          </div>
        ) : entries.length === 0 ? (
          <p className="text-white/40 text-[13px] py-10 text-center">No actions recorded.</p>
        ) : (
          <table className="w-full text-[12px] text-white/80 border border-white/8 rounded-lg overflow-hidden">
            <thead className="text-white/50 uppercase tracking-wide">
              <tr className="bg-white/3">
                <th className="text-left py-2 px-3">When</th>
                <th className="text-left py-2 px-3">Moderator</th>
                <th className="text-left py-2 px-3">Action</th>
                <th className="text-left py-2 px-3">Target</th>
                <th className="text-left py-2 px-3">Reason</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-white/5">
                  <td className="py-2 px-3 text-white/50">{timeAgo(e.createdAt)}</td>
                  <td className="py-2 px-3">@{e.moderatorUsername ?? "?"}</td>
                  <td className="py-2 px-3 font-mono text-[11px] text-[#f2b23a]">{e.action}</td>
                  <td className="py-2 px-3 font-mono text-[11px] text-white/60">
                    {e.targetType}:{e.targetId.slice(0, 8)}
                  </td>
                  <td className="py-2 px-3 text-white/45">{e.reason ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
}
