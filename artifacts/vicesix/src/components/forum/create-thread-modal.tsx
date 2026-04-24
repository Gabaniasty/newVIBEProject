import { useState } from "react";
import { X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CATEGORIES, CATEGORY_COLORS, type Category } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  queryKey: unknown[];
};

export default function CreateThreadModal({ open, onClose, queryKey }: Props) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("News");
  const [body, setBody] = useState("");

  const { mutate, isPending, error } = useMutation({
    mutationFn: api.createThread,
    onSuccess: ({ thread }) => {
      setTitle("");
      setCategory("News");
      setBody("");
      const prependThread = (old: { threads: import("@/lib/api").ThreadSummary[]; page: number; limit: number } | undefined) => {
        if (!old) return old;
        return { ...old, threads: [thread, ...old.threads] };
      };
      queryClient.setQueriesData<{ threads: import("@/lib/api").ThreadSummary[]; page: number; limit: number }>(
        { queryKey: ["threads", "new"] },
        prependThread,
      );
      queryClient.setQueriesData<{ threads: import("@/lib/api").ThreadSummary[]; page: number; limit: number }>(
        { queryKey: ["threads", "hot"] },
        prependThread,
      );
      queryClient.invalidateQueries({ queryKey });
      onClose();
    },
  });

  const errMsg =
    error && "data" in error
      ? (error as { data: { error?: string } }).data?.error
      : error?.message;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative w-full max-w-[560px] rounded-2xl border border-white/10 p-6 z-10"
        style={{
          background: "linear-gradient(180deg,rgba(15,15,22,.97),rgba(8,8,14,.99))",
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[16px] font-bold text-white">New Thread</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-white/40 hover:text-white/80 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutate({ title: title.trim(), category, body: body.trim() });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
              CATEGORY
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const color = CATEGORY_COLORS[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className="text-[11px] tracking-[0.12em] font-bold px-3 py-1.5 rounded-full transition border"
                    style={
                      active
                        ? {
                            color,
                            background: `${color}20`,
                            borderColor: `${color}60`,
                          }
                        : {
                            color: "rgba(255,255,255,0.4)",
                            background: "transparent",
                            borderColor: "rgba(255,255,255,0.08)",
                          }
                    }
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
              TITLE
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
              placeholder="What's on your mind?"
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff2fa6]/50 focus:ring-1 focus:ring-[#ff2fa6]/25 transition"
            />
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
              BODY
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={10000}
              required
              rows={6}
              placeholder="Share your thoughts with the VICESIX community…"
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff2fa6]/50 focus:ring-1 focus:ring-[#ff2fa6]/25 transition resize-none"
            />
            <p className="text-[11px] text-white/25 text-right mt-1">
              {body.length}/10000
            </p>
          </div>

          {errMsg && (
            <p className="text-[12px] text-red-400 bg-red-500/10 rounded px-3 py-2">
              {errMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="text-[13px] font-semibold text-white/45 hover:text-white/70 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || title.trim().length < 3 || body.trim().length < 10}
              className="px-5 py-2.5 rounded-md text-white text-[12px] tracking-[0.14em] font-bold uppercase disabled:opacity-50 transition"
              style={{
                background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
                boxShadow: "0 6px 24px rgba(255,47,166,0.3)",
              }}
            >
              {isPending ? "Posting…" : "Post Thread"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
