import { MessageSquare, Pin, Lock, Eye } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { api, type ThreadSummary } from "@/lib/api";
import { timeAgo, truncate, CATEGORY_COLORS, type Category } from "@/lib/utils";
import VoteButtons from "./vote-buttons";

type Props = {
  thread: ThreadSummary;
  queryKey: unknown[];
};

const YT_RE = /https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,20})/i;
const IMG_RE = /https?:\/\/[^\s<>"']+\.(?:png|jpg|jpeg|gif|webp|avif)(?:\?[^"'\s]*)?/i;

function extractMedia(body: string): { kind: "yt"; id: string } | { kind: "img"; url: string } | null {
  const yt = YT_RE.exec(body);
  if (yt) return { kind: "yt", id: yt[1] };
  const img = IMG_RE.exec(body);
  if (img) return { kind: "img", url: img[0] };
  return null;
}

function bodyPreview(body: string): string {
  // Strip markdown formatting lightly + URLs
  return body
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#>*_`~]/g, "")
    .trim();
}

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

  const catColor = CATEGORY_COLORS[thread.category as Category] ?? "#ff3b8a";
  const media = useMemo(() => extractMedia(thread.body ?? ""), [thread.body]);
  const isPoll = thread.type === "poll";

  return (
    <article
      className="flex gap-3 p-4 rounded-xl border border-white/6 bg-[#12151d] hover:bg-[#151925] hover:border-white/12 transition-all group cursor-pointer"
      onClick={() => navigate(`/thread/${thread.id}`)}
    >
      <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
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
            className="text-[10px] tracking-[0.1em] font-bold px-2 py-0.5 rounded-full"
            style={{
              color: catColor,
              background: `${catColor}18`,
              border: `1px solid ${catColor}40`,
            }}
          >
            {thread.category.toUpperCase()}
          </span>
          {thread.pinned && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{ color: "#f2b23a", background: "#f2b23a18", border: "1px solid #f2b23a40" }}
            >
              <Pin className="w-3 h-3" /> PINNED
            </span>
          )}
          {thread.locked && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full text-white/55 bg-white/4 border border-white/10"
            >
              <Lock className="w-3 h-3" /> LOCKED
            </span>
          )}
          {isPoll && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-[#46c6ff] bg-[#46c6ff18] border border-[#46c6ff40]">
              POLL
            </span>
          )}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); navigate(`/profile/${thread.authorId}`); }}
            className="flex items-center gap-1.5 hover:opacity-80 transition"
          >
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
              style={{ background: "#ff3b8a" }}
            >
              {(thread.authorUsername ?? "?").slice(0, 2).toUpperCase()}
            </div>
            <span className="text-[11px] text-white/35 hover:text-white/70">
              @{thread.authorUsername ?? "unknown"} · {timeAgo(thread.createdAt)}
            </span>
          </button>
        </div>

        <div className="flex gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-[15px] font-semibold text-white/90 group-hover:text-white transition leading-snug mb-1.5">
              {thread.title}
            </h3>
            {!isPoll && (
              <p className="text-[13px] text-white/50 leading-relaxed line-clamp-2">
                {truncate(bodyPreview(thread.body ?? ""), 200)}
              </p>
            )}
            {thread.tags && thread.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {thread.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[10px] font-medium text-white/50 bg-white/4 border border-white/8 rounded px-1.5 py-0.5"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {media && (
            <div className="shrink-0 w-24 h-16 rounded-md overflow-hidden border border-white/8 bg-black">
              {media.kind === "yt" ? (
                <img
                  src={`https://i.ytimg.com/vi/${media.id}/hqdefault.jpg`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={media.url}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  alt=""
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 mt-3 text-[12px] text-white/40">
          <span className="flex items-center gap-1.5 hover:text-white/70 transition">
            <MessageSquare className="w-3.5 h-3.5" />
            {thread.commentCount} {thread.commentCount === 1 ? "comment" : "comments"}
          </span>
          {typeof thread.viewCount === "number" && thread.viewCount > 0 && (
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {thread.viewCount}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
