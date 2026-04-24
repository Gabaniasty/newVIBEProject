import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Zap, Users, Crown } from "lucide-react";
import { api, type LeaderboardUser, type LeaderboardCrew } from "@/lib/api";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useAuth } from "@/contexts/auth-context";

type Tab = "global" | "weekly" | "crews";

const TABS: { key: Tab; label: string }[] = [
  { key: "global", label: "Global" },
  { key: "weekly", label: "This Week" },
  { key: "crews", label: "Crews" },
];

function rankColor(rank: number): string {
  if (rank === 1) return "#f2b23a";
  if (rank === 2) return "#9ba8b5";
  if (rank === 3) return "#cd7f32";
  return "rgba(255,255,255,0.25)";
}

function getRankTitle(level: number): string {
  if (level <= 5) return "Street Rookie";
  if (level <= 10) return "Hustler";
  if (level <= 18) return "Wheelman";
  if (level <= 28) return "Shot Caller";
  if (level <= 40) return "Mastermind";
  if (level <= 55) return "Kingpin";
  return "Vice Legend";
}

function UserRow({ entry, myId }: { entry: LeaderboardUser; myId?: string }) {
  const isMe = entry.id === myId;
  return (
    <Link href={`/profile/${entry.id}`}>
      <div
        className={[
          "flex items-center gap-4 px-5 py-3.5 rounded-xl border transition cursor-pointer",
          isMe
            ? "border-[#ff3b8a]/40 bg-[#ff3b8a]/5"
            : "border-white/6 bg-white/2 hover:bg-white/4",
        ].join(" ")}
      >
      <div
        className="w-7 text-center font-bold text-[13px] shrink-0"
        style={{ color: rankColor(entry.rank) }}
      >
        {entry.rank <= 3 ? (
          <Crown className="w-4 h-4 mx-auto" style={{ color: rankColor(entry.rank) }} />
        ) : (
          entry.rank
        )}
      </div>

      <div className="relative shrink-0">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
          style={{
            background: `linear-gradient(135deg, ${(entry as LeaderboardUser).neonColor ?? "#ff3b8a"}, #ff3b8a)`,
          }}
        >
          {entry.username.slice(0, 2).toUpperCase()}
        </div>
        <span
          className="absolute -bottom-0.5 -right-0.5 text-[8px] leading-none"
          title={entry.gender === "female" ? "Female" : "Male"}
        >
          {entry.gender === "female" ? "♀" : "♂"}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-white text-[13px] truncate">
            {entry.username}
          </span>
          {isMe && (
            <span className="text-[9px] tracking-widest text-[#ff3b8a] font-bold uppercase">
              you
            </span>
          )}
        </div>
        <span className="text-[10px] text-white/35">
          {getRankTitle(entry.level)} · L{entry.level}
        </span>
      </div>

      <div className="text-right shrink-0">
        <div className="flex items-center gap-1 justify-end">
          <Zap className="w-3 h-3 text-[#f2b23a]" />
          <span className="font-bold text-white text-[14px]">
            {entry.score.toLocaleString()}
          </span>
        </div>
        <p className="text-[9px] text-white/25 tracking-widest uppercase">XP</p>
      </div>
      </div>
    </Link>
  );
}

function CrewRow({ entry }: { entry: LeaderboardCrew }) {
  return (
    <Link href={`/crews/${entry.id}`}>
    <div className="flex items-center gap-4 px-5 py-3.5 rounded-xl border border-white/6 bg-white/2 hover:bg-white/4 transition cursor-pointer">
      <div
        className="w-7 text-center font-bold text-[13px] shrink-0"
        style={{ color: rankColor(entry.rank) }}
      >
        {entry.rank <= 3 ? (
          <Crown className="w-4 h-4 mx-auto" style={{ color: rankColor(entry.rank) }} />
        ) : (
          entry.rank
        )}
      </div>

      <div className="w-8 h-8 rounded-full bg-vice-gradient flex items-center justify-center shrink-0">
        <Users className="w-3.5 h-3.5 text-white" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-[#ff3b8a] bg-[#ff3b8a]/10 px-1.5 py-0.5 rounded tracking-widest">
            [{entry.tag}]
          </span>
          <span className="font-semibold text-white text-[13px] truncate">{entry.name}</span>
        </div>
        <span className="text-[10px] text-white/35">
          {entry.memberCount} member{entry.memberCount !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="text-right shrink-0">
        <div className="flex items-center gap-1 justify-end">
          <Zap className="w-3 h-3 text-[#f2b23a]" />
          <span className="font-bold text-white text-[14px]">
            {entry.score.toLocaleString()}
          </span>
        </div>
        <p className="text-[9px] text-white/25 tracking-widest uppercase">CREW XP</p>
      </div>
    </div>
    </Link>
  );
}

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("global");

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", tab],
    queryFn: () => api.getLeaderboard({ tab }),
    staleTime: 30000,
    enabled: !!user,
  });

  const entries = data?.entries ?? [];

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-widest uppercase text-vice-gradient">
            Leaderboard
          </h1>
          <p className="text-[12px] text-white/35 mt-1 tracking-wide">
            Top players and crews ranked by XP
          </p>
        </div>

        <div className="flex gap-1 p-1 bg-white/4 rounded-xl w-fit">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={[
                "px-5 py-2 rounded-lg text-[11px] font-bold tracking-widest uppercase transition",
                tab === t.key
                  ? "bg-vice-gradient text-white"
                  : "text-white/40 hover:text-white/70",
              ].join(" ")}
            >
              {t.label}
            </button>
          ))}
        </div>

        {isLoading && (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
          </div>
        )}

        {!isLoading && entries.length === 0 && (
          <div className="text-center py-20 text-white/25 text-sm">
            No data yet — be the first on the board.
          </div>
        )}

        <div className="space-y-2">
          {tab !== "crews"
            ? (entries as LeaderboardUser[]).map((entry) => (
                <UserRow key={entry.id} entry={entry} myId={user?.id} />
              ))
            : (entries as LeaderboardCrew[]).map((entry) => (
                <CrewRow key={entry.id} entry={entry} />
              ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
