import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Flame, Clock, TrendingUp, Filter, ChevronRight, Activity } from "lucide-react";
import { Link } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import ThreadCard from "@/components/forum/thread-card";
import CreateThreadModal from "@/components/forum/create-thread-modal";
import { api, type ViceEvent } from "@/lib/api";
import { CATEGORIES, CATEGORY_COLORS, type Category } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";

const EVENT_ACCENT: Record<string, string> = {
  countdown: "#ff3b8a",
  trailer: "#46c6ff",
  digest: "#f2b23a",
};

function EventBanner({ event }: { event: ViceEvent }) {
  const accent = EVENT_ACCENT[event.type] ?? "#ff3b8a";
  return (
    <Link href="/events">
      <div
        className="rounded-xl border px-4 py-3 mb-4 flex items-center gap-3 cursor-pointer transition-all hover:opacity-90"
        style={{ background: `${accent}0d`, borderColor: `${accent}30` }}
      >
        <span className="flex items-center gap-1 text-[9px] font-bold tracking-wider shrink-0 px-2 py-1 rounded"
          style={{ background: `${accent}20`, color: accent }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: accent }} />
          LIVE
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-bold text-white truncate">{event.title}</p>
          {event.xpMultiplier > 1 && (
            <p className="text-[11px] text-white/45">{event.xpMultiplier}× XP active for all posts</p>
          )}
          {event.coinReward > 0 && event.xpMultiplier === 1 && (
            <p className="text-[11px] text-white/45">◈ {event.coinReward} coins reward on participation</p>
          )}
        </div>
        <ChevronRight className="w-4 h-4 shrink-0" style={{ color: accent }} />
      </div>
    </Link>
  );
}

type Sort = "hot" | "new" | "top" | "active";

const SORT_OPTIONS: { id: Sort; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }[] = [
  { id: "hot", label: "Trending", icon: Flame },
  { id: "new", label: "New", icon: Clock },
  { id: "top", label: "Top", icon: TrendingUp },
  { id: "active", label: "Active", icon: Activity },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [sort, setSort] = useState<Sort>("hot");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [tagFilter, setTagFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [showCatFilter, setShowCatFilter] = useState(false);

  const queryKey = ["threads", sort, categoryFilter, tagFilter, page];

  const { data, isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () =>
      api.getThreads({
        sort,
        category: categoryFilter || undefined,
        tag: tagFilter || undefined,
        page,
      }),
    staleTime: 0,
  });

  const { data: eventsData } = useQuery({
    queryKey: ["events"],
    queryFn: api.getEvents,
    staleTime: 60000,
    enabled: !!user,
  });

  const activeEvents = eventsData?.events.filter((e) => e.isActive) ?? [];
  const threads = data?.threads ?? [];

  return (
    <DashboardLayout>
      <div className="max-w-[720px] mx-auto px-6 py-6">
        {activeEvents.slice(0, 2).map((ev) => (
          <EventBanner key={ev.id} event={ev} />
        ))}

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-1 bg-white/4 border border-white/8 rounded-lg p-1">
            {SORT_OPTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => { setSort(id); setPage(1); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold tracking-wide transition"
                style={
                  sort === id
                    ? {
                        background: "#ff3b8a",
                        color: "white",
                      }
                    : { color: "rgba(255,255,255,0.5)" }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCatFilter((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-[12px] font-semibold transition ${
                categoryFilter
                  ? "border-[#ff3b8a]/50 text-[#ff3b8a] bg-[#ff3b8a]/8"
                  : "border-white/10 text-white/50 hover:text-white/80"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              {categoryFilter || "All"}
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-white text-[12px] tracking-[0.14em] font-bold uppercase transition"
              style={{
                background: "#ff3b8a",
                boxShadow: "0 6px 20px rgba(255,47,166,0.3)",
              }}
            >
              <Plus className="w-4 h-4" />
              Create
            </button>
          </div>
        </div>

        {showCatFilter && (
          <div className="flex flex-wrap gap-2 mb-4 p-3 rounded-xl border border-white/8 bg-white/2">
            <button
              type="button"
              onClick={() => { setCategoryFilter(""); setPage(1); setShowCatFilter(false); }}
              className={`text-[11px] tracking-[0.12em] font-bold px-3 py-1.5 rounded-full border transition ${
                !categoryFilter
                  ? "bg-white/15 text-white border-white/30"
                  : "text-white/40 border-white/10 hover:border-white/20"
              }`}
            >
              All
            </button>
            {CATEGORIES.map((cat) => {
              const color = CATEGORY_COLORS[cat];
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => { setCategoryFilter(active ? "" : cat); setPage(1); setShowCatFilter(false); }}
                  className="text-[11px] tracking-[0.12em] font-bold px-3 py-1.5 rounded-full border transition"
                  style={
                    active
                      ? { color, background: `${color}20`, borderColor: `${color}60` }
                      : { color: "rgba(255,255,255,0.4)", background: "transparent", borderColor: "rgba(255,255,255,0.08)" }
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
          </div>
        ) : threads.length === 0 ? (
          <div className="text-center py-20">
            <Flame className="w-10 h-10 text-white/15 mx-auto mb-4" />
            <p className="text-white/40 text-[14px] font-medium">No threads yet.</p>
            <p className="text-white/25 text-[13px] mt-1">Be the first to post.</p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-5 px-5 py-2.5 rounded-lg text-white text-[12px] tracking-[0.14em] font-bold uppercase"
              style={{ background: "#ff3b8a" }}
            >
              + Create Thread
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {threads.map((thread) => (
              <ThreadCard key={thread.id} thread={thread} queryKey={queryKey} />
            ))}
          </div>
        )}

        {threads.length >= 20 && (
          <div className="flex items-center justify-center gap-4 mt-8">
            {page > 1 && (
              <button
                type="button"
                onClick={() => setPage((p) => p - 1)}
                disabled={isFetching}
                className="px-4 py-2 rounded-lg border border-white/15 text-[12px] font-semibold text-white/60 hover:text-white/90 hover:border-white/25 transition disabled:opacity-40"
              >
                Previous
              </button>
            )}
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={isFetching}
              className="px-4 py-2 rounded-lg border border-white/15 text-[12px] font-semibold text-white/60 hover:text-white/90 hover:border-white/25 transition disabled:opacity-40"
            >
              {isFetching ? "Loading…" : "Next Page"}
            </button>
          </div>
        )}
      </div>

      <CreateThreadModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        queryKey={queryKey}
      />
    </DashboardLayout>
  );
}
