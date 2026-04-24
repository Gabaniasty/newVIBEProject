import { useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type ThreadSummary } from "@/lib/api";
import { CATEGORIES, CATEGORY_COLORS, type Category } from "@/lib/utils";
import MarkdownEditor from "./markdown-editor";

type Props = {
  open: boolean;
  onClose: () => void;
  queryKey: unknown[];
  crewId?: string;
};

type Mode = "discussion" | "poll";

export default function CreateThreadModal({ open, onClose, queryKey, crewId }: Props) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("News");
  const [body, setBody] = useState("");
  const [mode, setMode] = useState<Mode>("discussion");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [multiSelect, setMultiSelect] = useState(false);

  const reset = () => {
    setTitle("");
    setCategory("News");
    setBody("");
    setMode("discussion");
    setTags([]);
    setTagInput("");
    setPollQuestion("");
    setPollOptions(["", ""]);
    setMultiSelect(false);
  };

  const { mutate, isPending, error } = useMutation({
    mutationFn: api.createThread,
    onSuccess: ({ thread }) => {
      reset();
      const page1Key = [...queryKey.slice(0, 4), 1];
      queryClient.setQueryData<{ threads: ThreadSummary[]; page: number; limit: number }>(
        page1Key,
        (old) => {
          if (!old) return old;
          return { ...old, threads: [thread, ...old.threads] };
        },
      );
      queryClient.invalidateQueries({ queryKey: ["threads"] });
      onClose();
    },
  });

  const errMsg =
    error && "data" in error
      ? (error as { data: { error?: string } }).data?.error
      : error?.message;

  function addTag(raw: string) {
    const clean = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!clean || clean.length < 2 || clean.length > 20) return;
    if (tags.length >= 5) return;
    if (tags.includes(clean)) return;
    setTags([...tags, clean]);
  }

  if (!open) return null;

  const submitValid =
    title.trim().length >= 3 &&
    body.trim().length >= 1 &&
    (mode === "discussion" ||
      (pollQuestion.trim().length >= 3 &&
        pollOptions.filter((o) => o.trim()).length >= 2));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />

      <div className="relative w-full max-w-[620px] rounded-2xl border border-white/10 bg-[#12151d] z-10 max-h-[90vh] overflow-y-auto scroll-thin">
        <div className="sticky top-0 flex items-center justify-between px-6 py-4 border-b border-white/8 bg-[#12151d]">
          <h2 className="text-[15px] font-bold text-white">
            {crewId ? "Post to Crew Subforum" : "New Thread"}
          </h2>
          <button type="button" onClick={onClose} className="text-white/40 hover:text-white/80 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const payload: Parameters<typeof api.createThread>[0] = {
              title: title.trim(),
              category,
              body: body.trim() || pollQuestion.trim(),
              crewId,
              tags,
              type: mode,
            };
            if (mode === "poll") {
              payload.poll = {
                question: pollQuestion.trim(),
                options: pollOptions.map((o) => o.trim()).filter(Boolean),
                multiSelect,
              };
            }
            mutate(payload);
          }}
          className="p-6 space-y-5"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("discussion")}
              className={`text-[12px] font-semibold px-3 py-1.5 rounded-md border transition ${
                mode === "discussion"
                  ? "bg-[#ff3b8a]/15 border-[#ff3b8a]/60 text-[#ff3b8a]"
                  : "border-white/10 text-white/45"
              }`}
            >
              Discussion
            </button>
            <button
              type="button"
              onClick={() => setMode("poll")}
              className={`text-[12px] font-semibold px-3 py-1.5 rounded-md border transition ${
                mode === "poll"
                  ? "bg-[#ff3b8a]/15 border-[#ff3b8a]/60 text-[#ff3b8a]"
                  : "border-white/10 text-white/45"
              }`}
            >
              Poll
            </button>
          </div>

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
                    className="text-[11px] tracking-[0.1em] font-bold px-3 py-1.5 rounded-full transition border"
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
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff3b8a]/50 transition"
            />
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
              TAGS ({tags.length}/5)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full bg-white/6 border border-white/10 text-white/75"
                >
                  #{t}
                  <button
                    type="button"
                    onClick={() => setTags(tags.filter((x) => x !== t))}
                    className="text-white/40 hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === ",") && tagInput) {
                    e.preventDefault();
                    addTag(tagInput);
                    setTagInput("");
                  }
                  if (e.key === "Backspace" && !tagInput && tags.length) {
                    setTags(tags.slice(0, -1));
                  }
                }}
                placeholder={tags.length >= 5 ? "Max 5" : "add tag…"}
                disabled={tags.length >= 5}
                className="flex-1 min-w-[120px] bg-transparent text-[12px] text-white placeholder-white/25 outline-none"
              />
            </div>
          </div>

          {mode === "discussion" ? (
            <div>
              <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
                BODY (MARKDOWN + AUTO-EMBEDS)
              </label>
              <MarkdownEditor
                value={body}
                onChange={setBody}
                rows={8}
                placeholder="Share your thoughts… Paste a YouTube URL or image URL on its own line to auto-embed."
                maxLength={10000}
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
                  POLL QUESTION
                </label>
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  maxLength={200}
                  placeholder="Ask the community…"
                  className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff3b8a]/50"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold">
                  OPTIONS
                </label>
                {pollOptions.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const next = [...pollOptions];
                        next[i] = e.target.value;
                        setPollOptions(next);
                      }}
                      maxLength={100}
                      placeholder={`Option ${i + 1}`}
                      className="flex-1 bg-white/5 border border-white/10 rounded-md px-3 py-2 text-[13px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff3b8a]/50"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions(pollOptions.filter((_, idx) => idx !== i))}
                        className="text-white/40 hover:text-white/80"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                {pollOptions.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions([...pollOptions, ""])}
                    className="flex items-center gap-1 text-[11px] text-white/50 hover:text-white/90"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add option
                  </button>
                )}
                <label className="flex items-center gap-2 text-[12px] text-white/60 mt-2">
                  <input
                    type="checkbox"
                    checked={multiSelect}
                    onChange={(e) => setMultiSelect(e.target.checked)}
                  />
                  Allow multiple selections
                </label>
              </div>
              <div>
                <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
                  OPTIONAL CONTEXT
                </label>
                <MarkdownEditor value={body} onChange={setBody} rows={4} maxLength={5000} />
              </div>
            </>
          )}

          {errMsg && (
            <p className="text-[12px] text-red-400 bg-red-500/10 rounded px-3 py-2">{errMsg}</p>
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
              disabled={isPending || !submitValid}
              className="px-5 py-2.5 rounded-md text-white text-[12px] tracking-[0.12em] font-bold uppercase disabled:opacity-50 transition bg-[#ff3b8a] hover:bg-[#ff5099]"
            >
              {isPending ? "Posting…" : "Post"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
