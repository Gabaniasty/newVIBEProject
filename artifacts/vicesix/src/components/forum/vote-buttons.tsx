import { ChevronUp, ChevronDown } from "lucide-react";

type VoteButtonsProps = {
  score: number;
  userVote: 1 | -1 | null;
  onVote: (value: 1 | -1 | 0) => void;
  isPending?: boolean;
  orientation?: "vertical" | "horizontal";
};

export default function VoteButtons({
  score,
  userVote,
  onVote,
  isPending = false,
  orientation = "vertical",
}: VoteButtonsProps) {
  const handleUpvote = () => onVote(userVote === 1 ? 0 : 1);
  const handleDownvote = () => onVote(userVote === -1 ? 0 : -1);

  const upActive = userVote === 1;
  const downActive = userVote === -1;

  if (orientation === "horizontal") {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleUpvote}
          disabled={isPending}
          className="flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-semibold transition disabled:opacity-50"
          style={{
            color: upActive ? "#ff3b8a" : "rgba(255,255,255,0.5)",
            background: upActive ? "rgba(255,47,166,0.1)" : "transparent",
          }}
        >
          <ChevronUp className="w-4 h-4" />
          <span className="tabular-nums">{score}</span>
        </button>
        <button
          type="button"
          onClick={handleDownvote}
          disabled={isPending}
          className="flex items-center gap-1 px-1.5 py-1 rounded-md text-[12px] font-semibold transition disabled:opacity-50"
          style={{
            color: downActive ? "#46c6ff" : "rgba(255,255,255,0.35)",
            background: downActive ? "rgba(58,139,210,0.1)" : "transparent",
          }}
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-0.5">
      <button
        type="button"
        onClick={handleUpvote}
        disabled={isPending}
        className="p-1 rounded transition disabled:opacity-50"
        style={{ color: upActive ? "#ff3b8a" : "rgba(255,255,255,0.4)" }}
        aria-label="Upvote"
      >
        <ChevronUp className="w-5 h-5" />
      </button>
      <span
        className="text-[13px] font-bold tabular-nums"
        style={{ color: upActive ? "#ff3b8a" : downActive ? "#46c6ff" : "rgba(255,255,255,0.7)" }}
      >
        {score}
      </span>
      <button
        type="button"
        onClick={handleDownvote}
        disabled={isPending}
        className="p-1 rounded transition disabled:opacity-50"
        style={{ color: downActive ? "#46c6ff" : "rgba(255,255,255,0.4)" }}
        aria-label="Downvote"
      >
        <ChevronDown className="w-5 h-5" />
      </button>
    </div>
  );
}
