import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  MessageSquare,
  Bookmark,
  BookmarkCheck,
  Pin,
  Lock,
  Unlock,
  Trash2,
  ChevronDown,
  ChevronRight,
  Reply,
} from "lucide-react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import VoteButtons from "@/components/forum/vote-buttons";
import RichContent from "@/components/forum/rich-content";
import ReactionBar from "@/components/forum/reaction-bar";
import PollWidget from "@/components/forum/poll-widget";
import MarkdownEditor from "@/components/forum/markdown-editor";
import { api, type CommentWithReplies, type ThreadDetail, type ThreadSummary } from "@/lib/api";
import { timeAgo, CATEGORY_COLORS, type Category } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";

const MAX_VISUAL_INDENT = 6;

function CommentBox({
  comment,
  depth = 0,
  threadId,
  queryKey,
  locked,
  canModerate,
}: {
  comment: CommentWithReplies;
  depth?: number;
  threadId: string;
  queryKey: unknown[];
  locked: boolean;
  canModerate: boolean;
}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [localVote, setLocalVote] = useState<1 | -1 | null>(comment.userVote);
  const [localScore, setLocalScore] = useState(comment.score);
  const [replying, setReplying] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [replyBody, setReplyBody] = useState("");

  const removed = comment.body === "[removed]";
  const indent = Math.min(depth, MAX_VISUAL_INDENT);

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

  const { mutate: del } = useMutation({
    mutationFn: () => api.deleteComment(comment.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  const canDelete = !removed && (canModerate || user?.id === comment.authorId);
  const replyCount = comment.replies?.length ?? 0;

  return (
    <div
      style={{ marginLeft: indent > 0 ? indent * 14 : 0 }}
      className={indent > 0 ? "border-l-2 border-white/8 pl-3 mt-3" : ""}
    >
      <div className="flex gap-3">
        <div className="shrink-0 mt-0.5">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
            style={{ background: "#ff3b8a" }}
          >
            {(comment.authorUsername ?? "?").slice(0, 2).toUpperCase()}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="text-white/40 hover:text-white/80"
              title={collapsed ? "Expand" : "Collapse"}
            >
              {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            <span className="text-[12px] font-semibold text-white/80">
              @{comment.authorUsername ?? "unknown"}
            </span>
            <span className="text-[11px] text-white/35">{timeAgo(comment.createdAt)}</span>
            {removed && (
              <span className="text-[10px] text-white/40 italic">[removed]</span>
            )}
            {collapsed && replyCount > 0 && (
              <span className="text-[11px] text-white/35">[{replyCount} hidden]</span>
            )}
          </div>

          {!collapsed && (
            <>
              {removed ? (
                <p className="text-[13px] text-white/35 italic">[comment removed]</p>
              ) : (
                <RichContent body={comment.body} className="text-[13px] text-white/80" />
              )}

              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <VoteButtons
                  score={localScore}
                  userVote={localVote}
                  onVote={vote}
                  isPending={votePending}
                  orientation="horizontal"
                />
                {!locked && !removed && (
                  <button
                    type="button"
                    onClick={() => setReplying((v) => !v)}
                    className="flex items-center gap-1 text-[11px] text-white/40 hover:text-white/70 transition"
                  >
                    <Reply className="w-3 h-3" /> Reply
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => del()}
                    className="flex items-center gap-1 text-[11px] text-white/40 hover:text-red-400 transition"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                )}
                {!removed && (
                  <ReactionBar
                    targetType="comment"
                    targetId={comment.id}
                    counts={comment.reactions ?? { fire: 0, eyes: 0, heart: 0, laugh: 0, down: 0 }}
                    mine={comment.myReactions ?? []}
                    size="sm"
                  />
                )}
              </div>

              {replying && (
                <div className="mt-3">
                  <MarkdownEditor
                    value={replyBody}
                    onChange={setReplyBody}
                    rows={3}
                    placeholder="Write a reply…"
                    maxLength={5000}
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => replyBody.trim() && reply(replyBody.trim())}
                      disabled={replyPending || !replyBody.trim()}
                      className="px-3 py-1.5 rounded-md text-white text-[11px] font-bold tracking-wide disabled:opacity-50 transition bg-[#ff3b8a] hover:bg-[#ff5099]"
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
            </>
          )}
        </div>
      </div>

      {!collapsed &&
        comment.replies?.map((r) => (
          <CommentBox
            key={r.id}
            comment={r}
            depth={depth + 1}
            threadId={threadId}
            queryKey={queryKey}
            locked={locked}
            canModerate={canModerate}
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

  const thread = data?.thread as ThreadDetail | undefined;
  const comments = data?.comments ?? [];

  const [localVote, setLocalVote] = useState<1 | -1 | null>(thread?.userVote ?? null);
  const [localScore, setLocalScore] = useState(thread?.score ?? 0);
  const [commentBody, setCommentBody] = useState("");
  const [bookmarked, setBookmarked] = useState<boolean>(false);

  useEffect(() => {
    if (thread) {
      setLocalScore(thread.score);
      setLocalVote(thread.userVote);
      setBookmarked(!!thread.bookmarked);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      queryClient.setQueriesData<{ threads: ThreadSummary[]; page: number; limit: number }>(
        { queryKey: ["threads"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            threads: old.threads.map((t) => (t.id === threadId ? { ...t, score, userVote } : t)),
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
    mutationFn: (body: string) => api.createComment(threadId, { body }),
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

  const { mutate: toggleBookmark } = useMutation({
    mutationFn: () => (bookmarked ? api.unbookmarkThread(threadId) : api.bookmarkThread(threadId)),
    onMutate: () => setBookmarked((b) => !b),
    onError: () => setBookmarked((b) => !b),
  });

  const { mutate: pin } = useMutation({
    mutationFn: () => api.pinThread(threadId, !(thread?.pinned ?? false)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  const { mutate: lock } = useMutation({
    mutationFn: () => api.lockThread(threadId, !(thread?.locked ?? false)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  const { mutate: del } = useMutation({
    mutationFn: () => api.deleteThread(threadId),
    onSuccess: () => navigate("/dashboard"),
  });

  const canModerate = user?.role === "moderator" || user?.role === "admin";
  const canDelete = canModerate || (user && thread && user.id === thread.authorId);

  const catColor = CATEGORY_COLORS[(thread?.category ?? "") as Category] ?? "#ff3b8a";

  return (
    <DashboardLayout>
      <div className="max-w-[760px] mx-auto px-6 py-6">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-[12px] text-white/45 hover:text-white/75 transition mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to feed
        </button>

        {isLoading && (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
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
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span
                  className="text-[10px] tracking-[0.12em] font-bold px-2 py-0.5 rounded-full"
                  style={{
                    color: catColor,
                    background: `${catColor}18`,
                    border: `1px solid ${catColor}40`,
                  }}
                >
                  {thread.category.toUpperCase()}
                </span>
                {thread.pinned && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ color: "#f2b23a", background: "#f2b23a18", border: "1px solid #f2b23a40" }}>
                    <Pin className="w-3 h-3" /> PINNED
                  </span>
                )}
                {thread.locked && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full text-white/55 bg-white/4 border border-white/10">
                    <Lock className="w-3 h-3" /> LOCKED
                  </span>
                )}
                <span className="text-[11px] text-white/35">
                  by @{thread.authorUsername ?? "unknown"} · {timeAgo(thread.createdAt)}
                </span>
              </div>

              <div className="flex gap-4">
                <div className="shrink-0 pt-1">
                  <VoteButtons
                    score={localScore}
                    userVote={localVote}
                    onVote={vote}
                    isPending={votePending}
                    orientation="vertical"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h1 className="text-[22px] font-bold text-white leading-snug mb-3">
                    {thread.title}
                  </h1>
                  {thread.tags && thread.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {thread.tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => navigate(`/tag/${t}`)}
                          className="text-[10px] font-medium text-white/60 bg-white/4 border border-white/8 rounded px-1.5 py-0.5 hover:text-white"
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                  )}
                  <RichContent body={thread.body} className="text-[14px] text-white/85" />
                  {thread.poll && (
                    <div className="mt-4">
                      <PollWidget poll={thread.poll} />
                    </div>
                  )}

                  <div className="flex items-center gap-3 mt-4 flex-wrap">
                    <ReactionBar
                      targetType="thread"
                      targetId={thread.id}
                      counts={thread.reactions ?? { fire: 0, eyes: 0, heart: 0, laugh: 0, down: 0 }}
                      mine={thread.myReactions ?? []}
                    />
                    <button
                      type="button"
                      onClick={() => toggleBookmark()}
                      className={`flex items-center gap-1.5 text-[12px] px-2 py-1 rounded-md border transition ${
                        bookmarked
                          ? "border-[#ff3b8a]/50 text-[#ff3b8a] bg-[#ff3b8a]/8"
                          : "border-white/10 text-white/55 hover:text-white"
                      }`}
                    >
                      {bookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      {bookmarked ? "Saved" : "Save"}
                    </button>

                    {canModerate && (
                      <>
                        <button
                          type="button"
                          onClick={() => pin()}
                          className="flex items-center gap-1.5 text-[12px] px-2 py-1 rounded-md border border-white/10 text-white/55 hover:text-white"
                        >
                          <Pin className="w-3.5 h-3.5" /> {thread.pinned ? "Unpin" : "Pin"}
                        </button>
                        <button
                          type="button"
                          onClick={() => lock()}
                          className="flex items-center gap-1.5 text-[12px] px-2 py-1 rounded-md border border-white/10 text-white/55 hover:text-white"
                        >
                          {thread.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          {thread.locked ? "Unlock" : "Lock"}
                        </button>
                      </>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm("Delete this thread?")) del();
                        }}
                        className="flex items-center gap-1.5 text-[12px] px-2 py-1 rounded-md border border-white/10 text-white/55 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>

            <div id="comments" className="border-t border-white/8 pt-6">
              <h2 className="text-[13px] font-semibold text-white/55 tracking-wide mb-5">
                {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
              </h2>

              {user && !thread.locked && (
                <div className="flex gap-3 mb-6">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5"
                    style={{ background: "#ff3b8a" }}
                  >
                    {user.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <MarkdownEditor
                      value={commentBody}
                      onChange={setCommentBody}
                      rows={3}
                      placeholder="Join the discussion…"
                      maxLength={5000}
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => commentBody.trim() && createComment(commentBody.trim())}
                        disabled={commenting || !commentBody.trim()}
                        className="px-4 py-2 rounded-lg text-white text-[12px] font-bold tracking-wide disabled:opacity-50 transition bg-[#ff3b8a] hover:bg-[#ff5099]"
                      >
                        {commenting ? "Posting…" : "Comment"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {thread.locked && (
                <p className="mb-6 text-[12px] text-white/45 italic flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" /> This thread is locked.
                </p>
              )}

              {comments.length === 0 ? (
                <div className="text-center py-10">
                  <MessageSquare className="w-8 h-8 text-white/15 mx-auto mb-3" />
                  <p className="text-white/35 text-[13px]">No comments yet. Start the discussion!</p>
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
                      locked={thread.locked ?? false}
                      canModerate={canModerate}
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
