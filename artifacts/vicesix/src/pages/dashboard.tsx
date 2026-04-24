import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Flame, Clock, TrendingUp, Filter } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import ThreadCard from "@/components/forum/thread-card";
import CreateThreadModal from "@/components/forum/create-thread-modal";
import { api } from "@/lib/api";
import { CATEGORIES, CATEGORY_COLORS, type Category } from "@/lib/utils";

type Sort = "hot" | "new" | "top";

const SORT_OPTIONS: { id: Sort; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }[] = [
  { id: "hot", label: "Trending", icon: Flame },
  { id: "new", label: "New", icon: Clock },
  { id: "top", label: "Top", icon: TrendingUp },
];

export default function DashboardPage() {
  const [sort, setSort] = useState<Sort>("hot");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [showCatFilter, setShowCatFilter] = useState(false);

  const queryKey = ["threads", sort, categoryFilter, page];

  const { data, isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () =>
      api.getThreads({
        sort,
        category: categoryFilter || undefined,
        page,
      }),
    staleTime: 0,
  });

  const threads = data?.threads ?? [];

  return (
    <DashboardLayout>
      <div className="max-w-[720px] mx-auto px-6 py-6">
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
                        background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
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
                  ? "border-[#ff2fa6]/50 text-[#ff2fa6] bg-[#ff2fa6]/8"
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
                background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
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
            <div className="w-8 h-8 rounded-full border-2 border-[#ff2fa6] border-t-transparent animate-spin" />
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
              style={{ background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)" }}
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
