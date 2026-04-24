import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, type ReactionType, type ReactionCounts } from "@/lib/api";

const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: "fire", emoji: "🔥", label: "Fire" },
  { type: "eyes", emoji: "👀", label: "Eyes" },
  { type: "heart", emoji: "❤️", label: "Heart" },
  { type: "laugh", emoji: "😂", label: "Laugh" },
  { type: "down", emoji: "👎", label: "Down" },
];

type Props = {
  targetType: "thread" | "comment";
  targetId: string;
  counts: ReactionCounts;
  mine: ReactionType[];
  size?: "sm" | "md";
};

export default function ReactionBar({ targetType, targetId, counts, mine, size = "md" }: Props) {
  const [localCounts, setLocalCounts] = useState<ReactionCounts>(counts);
  const [localMine, setLocalMine] = useState<ReactionType[]>(mine);

  const { mutate } = useMutation({
    mutationFn: (type: ReactionType) => api.react(targetType, targetId, type),
    onMutate: (type) => {
      const already = localMine.includes(type);
      const nextMine = already ? localMine.filter((t) => t !== type) : [...localMine, type];
      const nextCounts = { ...localCounts, [type]: Math.max(0, localCounts[type] + (already ? -1 : 1)) };
      setLocalMine(nextMine);
      setLocalCounts(nextCounts);
    },
    onSuccess: ({ counts: c, mine: m }) => {
      setLocalCounts(c);
      setLocalMine(m);
    },
  });

  const padding = size === "sm" ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-1 text-[12px]";

  return (
    <div className="flex flex-wrap items-center gap-1">
      {REACTIONS.map(({ type, emoji, label }) => {
        const active = localMine.includes(type);
        const count = localCounts[type] ?? 0;
        return (
          <button
            key={type}
            type="button"
            title={label}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              mutate(type);
            }}
            className={`flex items-center gap-1 rounded-full border transition ${padding} ${
              active
                ? "bg-[#ff3b8a]/15 border-[#ff3b8a]/50 text-white"
                : "bg-white/3 border-white/8 text-white/55 hover:text-white/90 hover:border-white/20"
            }`}
            style={{ transform: active ? "scale(1.02)" : undefined }}
          >
            <span>{emoji}</span>
            {count > 0 && <span className="tabular-nums font-semibold">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
