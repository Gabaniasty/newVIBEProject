import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Search } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import ThreadCard from "@/components/forum/thread-card";
import { api } from "@/lib/api";

export default function SearchPage() {
  const initial = new URLSearchParams(window.location.search).get("q") ?? "";
  const [q, setQ] = useState(initial);
  const [tab, setTab] = useState<"threads" | "users">("threads");
  const queryKey = ["search", q, tab];

  const { data, isFetching } = useQuery({
    queryKey,
    queryFn: () => api.search(q, "all"),
    enabled: q.trim().length > 0,
  });

  const threads = data?.threads ?? [];
  const users = data?.users ?? [];

  return (
    <DashboardLayout>
      <div className="max-w-[760px] mx-auto px-6 py-6">
        <header className="mb-6">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-white/10 bg-white/3 focus-within:border-[#ff3b8a]/50">
            <Search className="w-4 h-4 text-white/40" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search threads & users…"
              className="flex-1 bg-transparent text-[14px] text-white placeholder-white/30 outline-none"
            />
          </div>
        </header>

        <div className="flex items-center gap-1 mb-5 border-b border-white/8">
          {(["threads", "users"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-2 text-[12px] font-semibold tracking-wide capitalize border-b-2 transition ${
                tab === t ? "text-white border-[#ff3b8a]" : "text-white/40 border-transparent hover:text-white/70"
              }`}
            >
              {t} ({t === "threads" ? threads.length : users.length})
            </button>
          ))}
        </div>

        {q.trim() === "" ? (
          <p className="text-white/35 text-[13px] py-10 text-center">Type a query to start searching.</p>
        ) : isFetching ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
          </div>
        ) : tab === "threads" ? (
          threads.length === 0 ? (
            <p className="text-white/35 text-[13px] py-8 text-center">No threads found.</p>
          ) : (
            <div className="space-y-3">
              {threads.map((t) => (
                <ThreadCard key={t.id} thread={t} queryKey={queryKey} />
              ))}
            </div>
          )
        ) : users.length === 0 ? (
          <p className="text-white/35 text-[13px] py-8 text-center">No users found.</p>
        ) : (
          <div className="space-y-2">
            {users.map((u) => (
              <Link
                key={u.id}
                href={`/profile/${u.id}`}
                className="flex items-center justify-between p-3 rounded-lg border border-white/8 bg-white/3 hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                    style={{ background: u.neonColor ?? "#ff3b8a" }}
                  >
                    {u.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-white">@{u.username}</p>
                    <p className="text-[11px] text-white/40">L{u.level} · {u.xp.toLocaleString()} XP</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
