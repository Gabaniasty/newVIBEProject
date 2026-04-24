import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Tag } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import ThreadCard from "@/components/forum/thread-card";
import { api } from "@/lib/api";

export default function TagPage() {
  const params = useParams<{ tag: string }>();
  const tag = params.tag ?? "";
  const queryKey = ["threads", "tag", tag];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => api.getThreads({ tag, sort: "new" }),
    enabled: !!tag,
  });

  const threads = data?.threads ?? [];

  return (
    <DashboardLayout>
      <div className="max-w-[720px] mx-auto px-6 py-6">
        <header className="mb-6 flex items-center gap-3">
          <Tag className="w-5 h-5 text-[#46c6ff]" />
          <h1 className="text-[20px] font-bold text-white">#{tag}</h1>
          <span className="text-[12px] text-white/40">{threads.length} thread{threads.length === 1 ? "" : "s"}</span>
        </header>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
          </div>
        ) : threads.length === 0 ? (
          <p className="text-white/40 text-[13px] py-10 text-center">No threads with this tag yet.</p>
        ) : (
          <div className="space-y-3">
            {threads.map((t) => (
              <ThreadCard key={t.id} thread={t} queryKey={queryKey} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
