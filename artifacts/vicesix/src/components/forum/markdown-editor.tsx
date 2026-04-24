import { useEffect, useRef, useState } from "react";
import { Bold, Italic, Link as LinkIcon, List, ListOrdered, Quote, Code, Image as ImageIcon, Heading } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import RichContent from "./rich-content";

type Props = {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  minHeight?: number;
};

type ToolKey = "bold" | "italic" | "h" | "quote" | "code" | "ul" | "ol" | "link" | "image";

const TOOLS: { key: ToolKey; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }[] = [
  { key: "bold", label: "Bold", icon: Bold },
  { key: "italic", label: "Italic", icon: Italic },
  { key: "h", label: "Heading", icon: Heading },
  { key: "quote", label: "Quote", icon: Quote },
  { key: "code", label: "Code", icon: Code },
  { key: "ul", label: "Bullet list", icon: List },
  { key: "ol", label: "Numbered list", icon: ListOrdered },
  { key: "link", label: "Link", icon: LinkIcon },
  { key: "image", label: "Image URL", icon: ImageIcon },
];

function applyTool(text: string, start: number, end: number, key: ToolKey): { next: string; cursor: number } {
  const sel = text.slice(start, end);
  const before = text.slice(0, start);
  const after = text.slice(end);
  const wrap = (l: string, r = l) => ({
    next: `${before}${l}${sel || "text"}${r}${after}`,
    cursor: start + l.length + (sel ? sel.length : 4),
  });
  switch (key) {
    case "bold":
      return wrap("**");
    case "italic":
      return wrap("*");
    case "code":
      return sel.includes("\n") ? wrap("\n```\n", "\n```\n") : wrap("`");
    case "h":
      return { next: `${before}### ${sel || "Heading"}${after}`, cursor: start + 4 + (sel ? sel.length : 7) };
    case "quote":
      return { next: `${before}> ${sel || "quote"}${after}`, cursor: start + 2 + (sel ? sel.length : 5) };
    case "ul":
      return { next: `${before}- ${sel || "item"}${after}`, cursor: start + 2 + (sel ? sel.length : 4) };
    case "ol":
      return { next: `${before}1. ${sel || "item"}${after}`, cursor: start + 3 + (sel ? sel.length : 4) };
    case "link": {
      const url = window.prompt("Link URL", "https://") ?? "";
      if (!url) return { next: text, cursor: end };
      return { next: `${before}[${sel || "text"}](${url})${after}`, cursor: end + url.length + 4 };
    }
    case "image": {
      const url = window.prompt("Image URL", "https://") ?? "";
      if (!url) return { next: text, cursor: end };
      return { next: `${before}\n${url}\n${after}`, cursor: end + url.length + 2 };
    }
  }
}

function MentionPopover({
  query,
  onPick,
  pos,
}: {
  query: string;
  onPick: (username: string) => void;
  pos: { top: number; left: number };
}) {
  const { data } = useQuery({
    queryKey: ["userSearch", query],
    queryFn: () => api.userSearch(query),
    enabled: query.length >= 1,
    staleTime: 30000,
  });
  const users = data?.users ?? [];
  if (users.length === 0) return null;
  return (
    <div
      className="absolute z-50 rounded-lg border border-white/10 bg-[#12151d] shadow-xl py-1 min-w-[180px]"
      style={{ top: pos.top, left: pos.left }}
    >
      {users.map((u) => (
        <button
          key={u.id}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onPick(u.username);
          }}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] text-white/80 hover:bg-white/5"
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: u.neonColor ?? "#ff3b8a" }}
          />
          @{u.username}
        </button>
      ))}
    </div>
  );
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder,
  rows = 8,
  maxLength = 10000,
  minHeight,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionPos, setMentionPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [mentionStart, setMentionStart] = useState<number>(-1);

  function focusEnd(pos: number) {
    requestAnimationFrame(() => {
      const ta = ref.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(pos, pos);
    });
  }

  function handleTool(key: ToolKey) {
    const ta = ref.current;
    if (!ta) return;
    const { next, cursor } = applyTool(value, ta.selectionStart, ta.selectionEnd, key);
    if (next.length > maxLength) return;
    onChange(next);
    focusEnd(cursor);
  }

  function detectMention() {
    const ta = ref.current;
    if (!ta) return;
    const cur = ta.selectionStart;
    const upTo = value.slice(0, cur);
    const m = /(?:^|\s)@([a-zA-Z0-9_]{1,32})$/.exec(upTo);
    if (m) {
      setMentionQuery(m[1]);
      setMentionStart(cur - m[1].length);
      const rect = ta.getBoundingClientRect();
      const parentRect = ta.offsetParent?.getBoundingClientRect();
      const top = (parentRect ? rect.bottom - parentRect.top : rect.bottom) + 4;
      const left = parentRect ? rect.left - parentRect.left : rect.left;
      setMentionPos({ top, left });
    } else {
      setMentionQuery(null);
      setMentionStart(-1);
    }
  }

  useEffect(() => {
    detectMention();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function pickMention(username: string) {
    if (mentionStart < 0) return;
    const before = value.slice(0, mentionStart);
    const ta = ref.current;
    const cur = ta?.selectionStart ?? value.length;
    const after = value.slice(cur);
    const next = `${before}${username} ${after}`;
    onChange(next);
    setMentionQuery(null);
    focusEnd(before.length + username.length + 1);
  }

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-2 gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {TOOLS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              title={label}
              onClick={() => handleTool(key)}
              className="p-1.5 rounded-md text-white/45 hover:text-white hover:bg-white/8 transition"
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 bg-white/4 border border-white/8 rounded-md p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={`px-2 py-0.5 rounded ${tab === "write" ? "bg-white/10 text-white" : "text-white/45"}`}
          >
            Write
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={`px-2 py-0.5 rounded ${tab === "preview" ? "bg-white/10 text-white" : "text-white/45"}`}
          >
            Preview
          </button>
        </div>
      </div>
      {tab === "write" ? (
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
          onKeyUp={detectMention}
          onClick={detectMention}
          rows={rows}
          placeholder={placeholder}
          style={minHeight ? { minHeight } : undefined}
          className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-[13px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff3b8a]/50 transition resize-y font-mono"
        />
      ) : (
        <div className="min-h-[120px] rounded-md border border-white/10 bg-white/3 p-3">
          {value.trim() ? (
            <RichContent body={value} />
          ) : (
            <p className="text-white/30 text-[12px]">Nothing to preview.</p>
          )}
        </div>
      )}
      <div className="flex justify-end mt-1">
        <span className="text-[11px] text-white/30">
          {value.length}/{maxLength}
        </span>
      </div>
      {tab === "write" && mentionQuery !== null && (
        <MentionPopover query={mentionQuery} pos={mentionPos} onPick={pickMention} />
      )}
    </div>
  );
}
