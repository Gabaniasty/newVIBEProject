import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import VoteButtons from "@/components/forum/vote-buttons";
import { api, type CommentWithReplies, type ThreadSummary } from "@/lib/api";
import { timeAgo, CATEGORY_COLORS, type Category } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";

function CommentBox({
  comment,
  depth = 0,
  threadId,
  queryKey,
}: {
  comment: CommentWithReplies;
  depth?: number;
  threadId: string;
  queryKey: unknown[];
}) {
  const queryClient = useQueryClient();
  const [localVote, setLocalVote] = useState<1 | -1 | null>(comment.userVote);
  const [localScore, setLocalScore] = useState(comment.score);
  const [replying, setReplying] = useState(false);
  const [replyBody, setReplyBody] = useState("");

  const { mutate: vote, isPending: votePending } = useMutation({
    mutationFn: (value: 1 | -1 | 0) => api.voteComment(comment.id, value),
    onMutate: (value) => {
      const newVote = value === localVote ? null : value === 0 ? null : value;
      const delta = (newVote ?? 0) - (localVote ?? 0);
      setLocalVote(newVote);
      setLocalScore((s) => s + delta);
    },
    onSuccess: ({ score, userVote }) => {
      setLocalScore(score);
      setLocalVote(userVote);
    },
    onError: () => {
      setLocalVote(comment.userVote);
      setLocalScore(comment.score);
    },
  });

  const { mutate: reply, isPending: replyPending } = useMutation({
    mutationFn: (body: string) =>
      api.createComment(threadId, { body, parentId: comment.id }),
    onSuccess: () => {
      setReplyBody("");
      setReplying(false);
      queryClient.invalidateQueries({ queryKey });
      queryClient.setQueriesData<{ threads: ThreadSummary[]; page: number; limit: number }>(
        { queryKey: ["threads"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            threads: old.threads.map((t) =>
              t.id === threadId ? { ...t, commentCount: (t.commentCount ?? 0) + 1 } : t,
            ),
          };
        },
      );
    },
  });

  return (
    <div
      className={depth > 0 ? "border-l-2 border-white/8 pl-4 ml-4 mt-3" : ""}
    >
      <div className="flex gap-3">
        <div className="shrink-0 mt-0.5">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
            style={{ background: "linear-gradient(135deg,#ff2fa6,#ff7a3d)" }}
          >
            {(comment.authorUsername ?? "?").slice(0, 2).toUpperCase()}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[12px] font-semibold text-white/80">
              @{comment.authorUsername ?? "unknown"}
            </span>
            <span className="text-[11px] text-white/35">
              {timeAgo(comment.createdAt)}
            </span>
          </div>

          <p className="text-[13px] text-white/75 leading-relaxed whitespace-pre-wrap">
            {comment.body}
          </p>

          <div className="flex items-center gap-3 mt-2">
            <VoteButtons
              score={localScore}
              userVote={localVote}
              onVote={vote}
              isPending={votePending}
              orientation="horizontal"
            />
            {depth === 0 && (
              <button
                type="button"
                onClick={() => setReplying((v) => !v)}
                className="flex items-center gap-1 text-[11px] text-white/40 hover:text-white/70 transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Reply
              </button>
            )}
          </div>

          {replying && (
            <div className="mt-3">
              <textarea
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                rows={3}
                placeholder="Write a reply…"
                className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-[13px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff2fa6]/50 transition resize-none"
              />
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => replyBody.trim() && reply(replyBody.trim())}
                  disabled={replyPending || !replyBody.trim()}
                  className="px-3 py-1.5 rounded-md text-white text-[11px] font-bold tracking-wide disabled:opacity-50 transition"
                  style={{ background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)" }}
                >
                  {replyPending ? "Posting…" : "Reply"}
                </button>
                <button
                  type="button"
                  onClick={() => setReplying(false)}
                  className="text-[11px] text-white/40 hover:text-white/70 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {comment.replies?.map((reply) => (
        <CommentBox
          key={reply.id}
          comment={reply}
          depth={depth + 1}
          threadId={threadId}
          queryKey={queryKey}
        />
      ))}
    </div>
  );
}

export default function ThreadDetailPage() {
  const params = useParams<{ id: string }>();
  const threadId = params.id ?? "";
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const queryKey = ["thread", threadId];

  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => api.getThread(threadId),
    enabled: !!threadId,
  });

  const thread = data?.thread;
  const comments = data?.comments ?? [];

  const [localVote, setLocalVote] = useState<1 | -1 | null>(thread?.userVote ?? null);
  const [localScore, setLocalScore] = useState(thread?.score ?? 0);
  const [commentBody, setCommentBody] = useState("");

  useEffect(() => {
    if (thread) {
      setLocalVote(thread.userVote);
      setLocalScore(thread.score);
    }
  }, [thread?.id]);

  useEffect(() => {
    if (thread && window.location.hash === "#comments") {
      const el = document.getElementById("comments");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [thread?.id]);

  const { mutate: vote, isPending: votePending } = useMutation({
    mutationFn: (value: 1 | -1 | 0) => api.voteThread(threadId, value),
    onMutate: (value) => {
      const cur = localVote;
      const newVote = value === cur ? null : value === 0 ? null : value;
      const delta = (newVote ?? 0) - (cur ?? 0);
      setLocalVote(newVote);
      setLocalScore((s) => s + delta);
    },
    onSuccess: ({ score, userVote }) => {
      setLocalScore(score);
      setLocalVote(userVote);
      queryClient.invalidateQueries({ queryKey: ["threads"] });
      queryClient.setQueriesData<{ threads: ThreadSummary[]; page: number; limit: number }>(
        { queryKey: ["threads"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            threads: old.threads.map((t) =>
              t.id === threadId ? { ...t, score, userVote } : t,
            ),
          };
        },
      );
    },
    onError: () => {
      if (thread) {
        setLocalVote(thread.userVote);
        setLocalScore(thread.score);
      }
    },
  });

  const { mutate: createComment, isPending: commenting } = useMutation({
    mutationFn: (body: string) =>
      api.createComment(threadId, { body }),
    onSuccess: () => {
      setCommentBody("");
      queryClient.invalidateQueries({ queryKey });
      queryClient.setQueriesData<{ threads: ThreadSummary[]; page: number; limit: number }>(
        { queryKey: ["threads"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            threads: old.threads.map((t) =>
              t.id === threadId ? { ...t, commentCount: (t.commentCount ?? 0) + 1 } : t,
            ),
          };
        },
      );
    },
  });

  const catColor =
    CATEGORY_COLORS[(thread?.category ?? "") as Category] ?? "#ff2fa6";

  return (
    <DashboardLayout>
      <div className="max-w-[700px] mx-auto px-6 py-6">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-[12px] text-white/45 hover:text-white/75 transition mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to feed
        </button>

        {isLoading && (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-[#ff2fa6] border-t-transparent animate-spin" />
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-white/40 text-[14px]">Thread not found.</p>
          </div>
        )}

        {thread && (
          <>
            <article className="mb-8">
              <div className="flex items-center gap-2 mb-3">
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
                <span className="text-[11px] text-white/35">
                  by @{thread.authorUsername ?? "unknown"} ·{" "}
                  {timeAgo(thread.createdAt)}
                </span>
              </div>

              <div className="flex gap-4">
                <div className="shrink-0 pt-1">
                  <VoteButtons
                    score={thread ? localScore : 0}
                    userVote={thread ? localVote : null}
                    onVote={vote}
                    isPending={votePending}
                    orientation="vertical"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h1 className="text-[22px] font-bold text-white leading-snug mb-4">
                    {thread.title}
                  </h1>
                  <div className="prose prose-invert prose-sm max-w-none">
                    <p className="text-[14px] text-white/75 leading-relaxed whitespace-pre-wrap">
                      {thread.body}
                    </p>
                  </div>
                </div>
              </div>
            </article>

            <div id="comments" className="border-t border-white/8 pt-6">
              <h2 className="text-[13px] font-semibold text-white/55 tracking-wide mb-5">
                {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
              </h2>

              {user && (
                <div className="flex gap-3 mb-6">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5"
                    style={{ background: "linear-gradient(135deg,#ff2fa6,#ff7a3d)" }}
                  >
                    {user.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <textarea
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      rows={3}
                      placeholder="Join the discussion…"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-[13px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff2fa6]/50 focus:ring-1 focus:ring-[#ff2fa6]/20 transition resize-none"
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() =>
                          commentBody.trim() && createComment(commentBody.trim())
                        }
                        disabled={commenting || !commentBody.trim()}
                        className="px-4 py-2 rounded-lg text-white text-[12px] font-bold tracking-wide disabled:opacity-50 transition"
                        style={{
                          background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
                          boxShadow: "0 4px 16px rgba(255,47,166,0.25)",
                        }}
                      >
                        {commenting ? "Posting…" : "Comment"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {comments.length === 0 ? (
                <div className="text-center py-10">
                  <MessageSquare className="w-8 h-8 text-white/15 mx-auto mb-3" />
                  <p className="text-white/35 text-[13px]">
                    No comments yet. Start the discussion!
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {comments.map((comment) => (
                    <CommentBox
                      key={comment.id}
                      comment={comment}
                      depth={0}
                      threadId={threadId}
                      queryKey={queryKey}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
