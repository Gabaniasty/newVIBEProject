import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, type PollPayload } from "@/lib/api";

type Props = {
  poll: PollPayload;
};

export default function PollWidget({ poll }: Props) {
  const [options, setOptions] = useState(poll.options);
  const [mine, setMine] = useState<string[]>(poll.mine);
  const [totalVotes, setTotalVotes] = useState(poll.totalVotes);
  const [selected, setSelected] = useState<string[]>(poll.mine);

  const closed = !!(poll.closesAt && new Date(poll.closesAt) < new Date());
  const hasVoted = mine.length > 0;
  const showResults = hasVoted || closed;

  const { mutate, isPending } = useMutation({
    mutationFn: (optionIds: string[]) => api.votePoll(poll.id, optionIds),
    onSuccess: (r) => {
      setOptions((prev) =>
        prev.map((o) => ({ ...o, count: r.options.find((x) => x.id === o.id)?.count ?? o.count })),
      );
      setMine(r.mine);
      setTotalVotes(r.totalVotes);
    },
  });

  function toggle(id: string) {
    if (closed) return;
    if (poll.multiSelect) {
      setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    } else {
      setSelected([id]);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/3 p-4">
      <h3 className="text-[14px] font-semibold text-white mb-1">{poll.question}</h3>
      <p className="text-[11px] text-white/40 mb-3">
        {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
        {poll.closesAt && (closed
          ? " · Closed"
          : ` · Closes ${new Date(poll.closesAt).toLocaleDateString()}`)}
        {poll.multiSelect && " · Multiple choice"}
      </p>
      <div className="space-y-2">
        {options.map((o) => {
          const mineHere = mine.includes(o.id);
          const pct = totalVotes > 0 ? Math.round((o.count / totalVotes) * 100) : 0;
          return (
            <button
              key={o.id}
              type="button"
              disabled={showResults && !hasVoted ? false : false}
              onClick={() => toggle(o.id)}
              className={`relative w-full text-left rounded-md border px-3 py-2 transition overflow-hidden ${
                mineHere
                  ? "border-[#ff3b8a]/50 bg-[#ff3b8a]/8"
                  : selected.includes(o.id)
                    ? "border-white/25 bg-white/6"
                    : "border-white/8 bg-white/3 hover:border-white/15"
              }`}
            >
              {showResults && (
                <div
                  className="absolute inset-y-0 left-0 bg-[#ff3b8a]/15 transition-all"
                  style={{ width: `${pct}%` }}
                />
              )}
              <div className="relative flex items-center justify-between">
                <span className="text-[13px] text-white/90">{o.label}</span>
                {showResults && (
                  <span className="text-[11px] font-semibold text-white/70 tabular-nums">
                    {pct}% · {o.count}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      {!hasVoted && !closed && (
        <button
          type="button"
          onClick={() => selected.length && mutate(selected)}
          disabled={!selected.length || isPending}
          className="mt-3 px-4 py-1.5 rounded-md text-white text-[12px] font-semibold bg-[#ff3b8a] hover:bg-[#ff5099] disabled:opacity-40"
        >
          {isPending ? "Voting…" : "Vote"}
        </button>
      )}
    </div>
  );
}
