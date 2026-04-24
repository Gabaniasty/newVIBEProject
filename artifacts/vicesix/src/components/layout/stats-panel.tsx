import { useState, useEffect, useCallback, useRef } from "react";
import {
  Star,
  Moon,
  Zap,
  Users,
  Flame,
  Clock,
  TrendingUp,
  MessageSquare,
  Plus,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { api, type ActiveBoost } from "@/lib/api";

const BOOST_ICONS: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  night_owl: Moon,
  rapid_poster: Zap,
  crowd_favorite: Star,
  streak_multiplier: Flame,
  hype_mode: TrendingUp,
};

const BOOST_COLORS: Record<string, { bg: string; text: string }> = {
  night_owl: { bg: "bg-[#ff2fa6]/15", text: "text-[#ff8ec8]" },
  rapid_poster: { bg: "bg-[#e7c64a]/15", text: "text-[#ffd76b]" },
  crowd_favorite: { bg: "bg-[#3ad26b]/15", text: "text-[#6ee8a0]" },
  streak_multiplier: { bg: "bg-[#ff7a3d]/15", text: "text-[#ffb38c]" },
  hype_mode: { bg: "bg-[#6c4bd4]/15", text: "text-[#b090f8]" },
};

const AVAILABLE_BOOSTS = [
  { type: "night_owl", label: "Night Owl", desc: "+10% XP (Evenings)" },
  { type: "rapid_poster", label: "Rapid Poster", desc: "+15% XP posting" },
  { type: "crowd_favorite", label: "Crowd Favorite", desc: "+20% rep from votes" },
  { type: "streak_multiplier", label: "Streak Multiplier", desc: "Scaling XP from streak" },
  { type: "hype_mode", label: "Hype Mode", desc: "+25% XP trending" },
];

function getRankTitle(level: number): string {
  if (level <= 5) return "Street Rookie";
  if (level <= 10) return "Hustler";
  if (level <= 18) return "Wheelman";
  if (level <= 28) return "Shot Caller";
  if (level <= 40) return "Mastermind";
  if (level <= 55) return "Kingpin";
  return "Vice Legend";
}

function xpForLevel(level: number): number {
  return level <= 1 ? 0 : (level - 1) * level * 50;
}

function xpProgress(totalXp: number, level: number) {
  const floor = xpForLevel(level);
  const ceiling = xpForLevel(level + 1);
  const current = totalXp - floor;
  const needed = ceiling - floor;
  return { current, needed, pct: Math.min(100, Math.round((current / needed) * 100)) };
}

function fmtCountdown(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function StatRow({ label, value, icon: Icon }: { label: string; value: number | string; icon?: React.ComponentType<React.SVGProps<SVGSVGElement>> }) {
  return (
    <div className="flex items-center justify-between text-[12px]">
      <div className="flex items-center gap-1.5 text-white/50">
        {Icon && <Icon className="w-3 h-3" />}
        <span className="tracking-[0.12em]">{label}</span>
      </div>
      <span className="font-semibold text-white/85 tabular-nums">{value}</span>
    </div>
  );
}

function BoostCard({ boost, tick }: { boost: ActiveBoost; tick: number }) {
  const Icon = BOOST_ICONS[boost.type] ?? Moon;
  const colors = BOOST_COLORS[boost.type] ?? { bg: "bg-white/5", text: "text-white/60" };
  void tick;
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-white/4 border border-white/5">
      <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${colors.bg}`}>
        <Icon className={`w-3.5 h-3.5 ${colors.text}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-semibold text-white/90">{boost.label}</p>
        <p className="text-[10px] text-white/45">{boost.desc}</p>
        <div className="flex items-center gap-1 mt-1">
          <Clock className="w-2.5 h-2.5 text-white/30" />
          <span className="text-[10px] text-white/35 tabular-nums">{fmtCountdown(boost.expiresAt)}</span>
        </div>
      </div>
    </div>
  );
}

export default function StatsPanel() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tick, setTick] = useState(0);
  const [showActivate, setShowActivate] = useState(false);
  const [levelUpFlash, setLevelUpFlash] = useState(false);
  const prevLevelRef = useRef<number | null>(null);

  const { data: liveUser } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.getMe().then((r) => r.user),
    refetchInterval: 30000,
    staleTime: 0,
    enabled: !!user,
  });

  useEffect(() => {
    if (!liveUser) return;
    const prev = prevLevelRef.current;
    if (prev !== null && liveUser.level > prev) {
      setLevelUpFlash(true);
      setTimeout(() => setLevelUpFlash(false), 1500);
    }
    prevLevelRef.current = liveUser.level;
  }, [liveUser?.level]);

  const { data: boostsData } = useQuery({
    queryKey: ["boosts"],
    queryFn: api.getBoosts,
    refetchInterval: 30000,
    enabled: !!user,
  });

  const activeBoosts = boostsData?.boosts ?? [];

  const { mutate: activateBoost, isPending: activating } = useMutation({
    mutationFn: (type: string) => api.activateBoost(type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["boosts"] });
      setShowActivate(false);
    },
  });

  const isBoostActive = useCallback((type: string) =>
    activeBoosts.some((b) => b.type === type), [activeBoosts]);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  if (!liveUser) return null;

  const neonColor = liveUser.neonColor ?? "#ff2fa6";
  const rankTitle = getRankTitle(liveUser.level);
  const { current: xpCurrent, needed: xpNeeded, pct: xpPct } = xpProgress(liveUser.xp, liveUser.level);

  return (
    <aside className="w-[290px] shrink-0 panel border-l border-white/8 overflow-y-auto scroll-thin">
      <div className="p-5 space-y-5">
        <div className="flex items-center gap-2 text-[11px] tracking-[0.2em] font-semibold text-white/40">
          <span>{(liveUser.gender ?? "male").toUpperCase()}</span>
          <span className="h-px flex-1 bg-white/10" />
          <span>PROFILE</span>
        </div>

        <div className={`text-center transition-all duration-300 ${levelUpFlash ? "level-up-flash" : ""}`}>
          <div className="text-[10px] tracking-[0.3em] text-white/40 mb-1">RANK</div>
          <div
            className="font-extrabold text-[22px] leading-none mb-1"
            style={{
              background: "linear-gradient(90deg,#ff2fa6,#ff6a3d)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {rankTitle.toUpperCase()}
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] font-semibold text-white/70">
            <Star className="w-3 h-3" style={{ color: neonColor, fill: neonColor }} />
            LEVEL {liveUser.level}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-white/40 tracking-[0.12em]">XP PROGRESS</span>
            <span className="text-white/60 font-medium tabular-nums text-[10px]">
              {xpCurrent.toLocaleString()} / {xpNeeded.toLocaleString()}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
            <div
              className="h-full rounded-full bg-vice-gradient transition-all duration-700"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <p className="text-[10px] text-white/30 mt-1 text-right tabular-nums">
            {liveUser.xp.toLocaleString()} total XP
          </p>
        </div>

        <div>
          <div className="text-[11px] tracking-[0.2em] font-semibold text-white/40 mb-2.5">STATS</div>
          <div className="space-y-2">
            <StatRow label="REPUTATION" value={liveUser.reputation} icon={Star} />
            <StatRow label="INFLUENCE" value={liveUser.influence} icon={TrendingUp} />
            <StatRow label="CREDIBILITY" value={liveUser.credibility} icon={Users} />
          </div>
        </div>

        <div>
          <div className="text-[11px] tracking-[0.2em] font-semibold text-white/40 mb-2.5">ACTIVITY</div>
          <div className="space-y-2">
            <StatRow label="THREADS" value={liveUser.threadCount} icon={Flame} />
            <StatRow label="COMMENTS" value={liveUser.commentCount} icon={MessageSquare} />
            <StatRow label="UPVOTES" value={liveUser.upvotesReceived} icon={Zap} />
            <StatRow
              label="STREAK"
              value={`${liveUser.dailyStreak ?? 0}d`}
              icon={Clock}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <div className="text-[11px] tracking-[0.2em] font-semibold text-white/40">ACTIVE BOOSTS</div>
            <button
              type="button"
              onClick={() => setShowActivate((v) => !v)}
              className="flex items-center gap-1 text-[10px] tracking-[0.12em] text-white/30 hover:text-white/60 transition"
            >
              <Plus className="w-3 h-3" />
              ACTIVATE
            </button>
          </div>

          {showActivate && (
            <div className="mb-3 space-y-1.5 p-3 rounded-lg bg-white/3 border border-white/6">
              <p className="text-[10px] tracking-[0.12em] text-white/40 mb-2">CHOOSE A BOOST</p>
              {AVAILABLE_BOOSTS.map((b) => {
                const active = isBoostActive(b.type);
                return (
                  <button
                    key={b.type}
                    type="button"
                    disabled={active || activating}
                    onClick={() => activateBoost(b.type)}
                    className={[
                      "w-full text-left px-3 py-2 rounded-md text-[11px] transition",
                      active
                        ? "text-white/25 cursor-not-allowed bg-white/2"
                        : "text-white/70 hover:text-white hover:bg-white/6 bg-white/3",
                    ].join(" ")}
                  >
                    <span className="font-semibold">{b.label}</span>
                    <span className="text-white/40 ml-2">{b.desc}</span>
                    {active && <span className="ml-2 text-[9px] text-[#3ad26b]">ACTIVE</span>}
                  </button>
                );
              })}
            </div>
          )}

          {activeBoosts.length === 0 ? (
            <p className="text-[11px] text-white/25 text-center py-2">No active boosts</p>
          ) : (
            <div className="space-y-2">
              {activeBoosts.map((b) => (
                <BoostCard key={b.id} boost={b} tick={tick} />
              ))}
            </div>
          )}
        </div>

        <a
          href="/avatar"
          className="flex items-center justify-center w-full py-2.5 rounded-md border border-white/10 text-[11px] tracking-[0.18em] font-semibold text-white/55 hover:text-white/80 hover:border-white/20 transition uppercase"
        >
          Customize Avatar
        </a>
      </div>
    </aside>
  );
}
