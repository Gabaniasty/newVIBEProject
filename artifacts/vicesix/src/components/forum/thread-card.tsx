import { MessageSquare } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "wouter";
import { api, type ThreadSummary } from "@/lib/api";
import { timeAgo, truncate, CATEGORY_COLORS, type Category } from "@/lib/utils";
import VoteButtons from "./vote-buttons";

type Props = {
  thread: ThreadSummary;
  queryKey: unknown[];
};

export default function ThreadCard({ thread, queryKey }: Props) {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [localVote, setLocalVote] = useState<1 | -1 | null>(thread.userVote);
  const [localScore, setLocalScore] = useState(thread.score);

  const { mutate: vote, isPending } = useMutation({
    mutationFn: (value: 1 | -1 | 0) => api.voteThread(thread.id, value),
    onMutate: (value) => {
      const newVote = value === localVote ? null : (value === 0 ? null : value);
      const delta = (newVote ?? 0) - (localVote ?? 0);
      setLocalVote(newVote);
      setLocalScore((s) => s + delta);
    },
    onSuccess: ({ score, userVote }) => {
      setLocalScore(score);
      setLocalVote(userVote);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      setLocalVote(thread.userVote);
      setLocalScore(thread.score);
    },
  });

  const catColor =
    CATEGORY_COLORS[thread.category as Category] ?? "#ff2fa6";

  return (
    <article className="flex gap-4 p-4 rounded-xl border border-white/6 bg-white/2 hover:bg-white/4 hover:border-white/10 transition-all group">
      <div className="shrink-0 pt-0.5">
        <VoteButtons
          score={localScore}
          userVote={localVote}
          onVote={vote}
          isPending={isPending}
          orientation="vertical"
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span
            className="text-[10px] tracking-[0.14em] font-bold px-2 py-0.5 rounded-full"
            style={{
              color: catColor,
              background: `${catColor}18`,
              border: `1px solid ${catColor}40`,
            }}
          >
            {thread.category.toUpperCase()}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); navigate(`/profile/${thread.authorId}`); }}
              className="flex items-center gap-1.5 hover:opacity-80 transition"
            >
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
                style={{ background: "linear-gradient(135deg,#ff2fa6,#ff7a3d)" }}
              >
                {(thread.authorUsername ?? "?").slice(0, 2).toUpperCase()}
              </div>
              <span className="text-[11px] text-white/35 hover:text-white/70">
                @{thread.authorUsername ?? "unknown"} · {timeAgo(thread.createdAt)}
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="text-left w-full"
          onClick={() => navigate(`/thread/${thread.id}`)}
        >
          <h3 className="text-[15px] font-semibold text-white/90 group-hover:text-white transition leading-snug mb-1.5">
            {thread.title}
          </h3>
          <p className="text-[13px] text-white/50 leading-relaxed line-clamp-2">
            {truncate(thread.body, 200)}
          </p>
        </button>

        <div className="flex items-center gap-4 mt-3">
          <button
            type="button"
            onClick={() => navigate(`/thread/${thread.id}#comments`)}
            className="flex items-center gap-1.5 text-[12px] text-white/40 hover:text-white/70 transition"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {thread.commentCount}{" "}
            {thread.commentCount === 1 ? "comment" : "comments"}
          </button>
        </div>
      </div>
    </article>
  );
}
