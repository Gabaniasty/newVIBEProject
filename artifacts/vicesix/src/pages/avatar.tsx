import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Moon,
  Star,
  Grid3x3,
  RefreshCcw,
  Save,
  Zap,
  Flame,
  TrendingUp,
  Clock,
  Shield,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import heroImg from "@assets/ChatGPT_Image_Apr_23,_2026,_11_40_33_PM_1776989655009.png";
import Avatar3D from "@/components/avatar3d";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";

type Gender = "male" | "female";

const GENDERS: { id: Gender; label: string }[] = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
];

const NEON_COLORS = [
  { color: "#ff2fa6", name: "Vice Pink" },
  { color: "#e7c64a", name: "Neon Gold" },
  { color: "#3ad26b", name: "Toxic Green" },
  { color: "#ff5b3a", name: "Sunset" },
  { color: "#3a8bd2", name: "Cobalt" },
  { color: "#6c4bd4", name: "Ultraviolet" },
];

const BADGE_META: Record<string, { label: string; color: string }> = {
  neon_frame: { label: "Neon Frame", color: "#ff2fa6" },
  gold_frame: { label: "Gold Frame", color: "#e7c64a" },
  vice_crown: { label: "Vice Crown", color: "#bf00ff" },
  countdown_badge: { label: "Countdown OG", color: "#ff6b00" },
};

const BOOST_ICONS: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  night_owl: Moon,
  rapid_poster: Zap,
  crowd_favorite: Star,
  streak_multiplier: Flame,
  hype_mode: TrendingUp,
  default: Users,
};

const BOOST_COLORS: Record<string, { bg: string; color: string }> = {
  night_owl: { bg: "bg-[#ff2fa6]/15", color: "text-[#ff8ec8]" },
  rapid_poster: { bg: "bg-[#e7c64a]/15", color: "text-[#ffd76b]" },
  crowd_favorite: { bg: "bg-[#3ad26b]/15", color: "text-[#6ee8a0]" },
  streak_multiplier: { bg: "bg-[#ff7a3d]/15", color: "text-[#ffb38c]" },
  hype_mode: { bg: "bg-[#6c4bd4]/15", color: "text-[#b090f8]" },
  default: { bg: "bg-white/8", color: "text-white/60" },
};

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

function fmtCountdown(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function AvatarStage({ gender, accent }: { gender: Gender; accent: string }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center pl-[420px] pr-[340px] pointer-events-none">
      <div className="relative flex flex-col items-center">
        <div
          className="absolute -bottom-6 w-[360px] h-[80px] rounded-[50%] blur-2xl opacity-70"
          style={{ background: `radial-gradient(closest-side, ${accent}cc, transparent)` }}
        />
        <div
          className="absolute inset-0 -m-10 rounded-[40px] opacity-40 blur-3xl"
          style={{ background: `radial-gradient(closest-side, ${accent}66, transparent)` }}
        />
        <div className="relative pointer-events-auto" style={{ width: 640, height: 760 }}>
          <Avatar3D accent={accent} gender={gender} />
        </div>
        <div className="mt-6 text-center pointer-events-auto">
          <div className="text-[10px] tracking-[0.3em] text-white/45 mb-1.5">CURRENT BUILD</div>
          <div className="text-[13px] tracking-[0.18em] font-semibold" style={{ color: accent }}>
            {gender === "male" ? "Male" : "Female"}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] tracking-[0.18em] font-semibold text-white/55 mb-3">
      {children}
    </div>
  );
}

function GenderTile({
  active,
  onClick,
  label,
  accent,
  variant,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  accent: string;
  variant: Gender;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      data-active={active}
      className="swatch-tile group relative h-28 w-full rounded-md flex flex-col items-center justify-center gap-2 text-white/75 hover:text-white transition outline-none"
      style={active ? { boxShadow: `inset 0 0 0 1px ${accent}aa, 0 0 24px ${accent}33` } : undefined}
    >
      <GenderIcon variant={variant} active={active} accent={accent} />
      <span className="text-[12px] tracking-[0.18em] font-semibold uppercase">{label}</span>
    </button>
  );
}

function GenderIcon({ variant, active, accent }: { variant: Gender; active: boolean; accent: string }) {
  const stroke = active ? accent : "rgba(255,255,255,0.7)";
  if (variant === "male") {
    return (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="11" r="5.5" stroke={stroke} strokeWidth="2" />
        <path d="M9 33c0-6 5-10 11-10s11 4 11 10" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <path d="M14 33v-3M26 33v-3" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="11" r="5.5" stroke={stroke} strokeWidth="2" />
      <path
        d="M12 34l3-12c.6-2.4 2.7-4 5-4h0c2.3 0 4.4 1.6 5 4l3 12"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AvatarPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();

  const [gender, setGender] = useState<Gender>((user?.gender as Gender) ?? "male");
  const [selectedColor, setSelectedColor] = useState<string>(user?.neonColor ?? "#ff2fa6");
  const [savedFlash, setSavedFlash] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (user) {
      setGender((user.gender as Gender) ?? "male");
      setSelectedColor(user.neonColor ?? "#ff2fa6");
    }
  }, [user?.id]);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const { data: liveUser } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.getMe().then((r) => r.user),
    refetchInterval: 30000,
    staleTime: 0,
    enabled: !!user,
  });

  const { data: boostsData } = useQuery({
    queryKey: ["boosts"],
    queryFn: api.getBoosts,
    refetchInterval: 30000,
    enabled: !!user,
  });

  const { data: storeData } = useQuery({
    queryKey: ["store-items"],
    queryFn: api.getStoreItems,
    enabled: !!user,
  });

  const activeBoosts = boostsData?.boosts ?? [];

  const availableColors = useMemo(() => {
    const purchased = (storeData?.items ?? [])
      .filter((i) => i.type === "cosmetic" && i.owned && typeof i.metadata.neonColor === "string")
      .map((i) => ({ color: i.metadata.neonColor as string, name: i.name }));
    const combined = [...NEON_COLORS];
    for (const pc of purchased) {
      if (!combined.find((c) => c.color === pc.color)) combined.push(pc);
    }
    return combined;
  }, [storeData]);

  const accentColor = selectedColor;

  const level = liveUser?.level ?? 1;
  const totalXp = liveUser?.xp ?? 0;
  const floor = xpForLevel(level);
  const ceiling = xpForLevel(level + 1);
  const xpCurrent = totalXp - floor;
  const xpNeeded = ceiling - floor;
  const xpPct = Math.min(100, Math.round((xpCurrent / xpNeeded) * 100));
  const rankTitle = getRankTitle(level);

  const { mutate: saveCharacter, isPending: isSaving } = useMutation({
    mutationFn: () => api.saveCharacter({ gender, neonColor: selectedColor }),
    onSuccess: ({ user: updated }) => {
      queryClient.setQueryData(["me"], updated);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1400);
    },
  });

  const handleReset = () => {
    setGender((user?.gender as Gender) ?? "male");
    setSelectedColor(user?.neonColor ?? "#ff2fa6");
  };

  return (
    <div
      className="relative h-screen w-screen overflow-hidden text-white"
      style={{ ["--accent-rgb" as string]: accentColor } as React.CSSProperties}
    >
      <img
        src={heroImg}
        alt=""
        aria-hidden
        className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none scale-110 blur-2xl opacity-55"
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/40 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-l from-black/85 via-black/30 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/80 pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-70"
        style={{
          background: `radial-gradient(55% 70% at 55% 55%, ${accentColor}33, transparent 60%), radial-gradient(50% 60% at 80% 70%, rgba(255,90,40,0.22), transparent 60%)`,
        }}
      />

      <AvatarStage gender={gender} accent={accentColor} />

      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-2">
          <span className="font-extrabold tracking-tight text-xl">
            VICE<span className="text-vice-gradient">SIX</span>
          </span>
        </div>
        {user && (
          <div className="flex items-center gap-4">
            <span className="text-[12px] tracking-[0.12em] text-white/55">{user.username}</span>
            <button
              type="button"
              onClick={() => logout()}
              className="text-[11px] tracking-[0.18em] font-semibold uppercase text-white/40 hover:text-white/70 transition"
            >
              Sign Out
            </button>
          </div>
        )}
      </header>

      <aside className="absolute top-0 left-0 h-full z-20 w-[420px] max-w-[42vw] panel border-r border-white/5 px-8 pt-24 pb-6 flex flex-col">
        <div className="flex items-center gap-3 mb-3 text-white/55">
          <Grid3x3 className="w-3.5 h-3.5" />
          <span className="h-px w-6 bg-white/30" />
          <span className="text-[11px] tracking-[0.22em] font-semibold">AVATAR</span>
        </div>

        <h1 className="font-extrabold leading-none text-[44px] tracking-tight mb-3">
          YOUR <span className="text-vice-gradient">AVATAR</span>
        </h1>
        <p className="text-[13px] leading-relaxed text-white/55 max-w-[300px] mb-7">
          This is your digital you in Vice City. Pick your character and accent — own your style.
        </p>

        <div className="flex-1 overflow-y-auto scroll-thin pr-1 -mr-2 space-y-6">
          <section>
            <SectionLabel>CHARACTER</SectionLabel>
            <div className="grid grid-cols-2 gap-3">
              {GENDERS.map((g) => (
                <GenderTile
                  key={g.id}
                  variant={g.id}
                  label={g.label}
                  accent={accentColor}
                  active={gender === g.id}
                  onClick={() => setGender(g.id)}
                />
              ))}
            </div>
          </section>

          <section>
            <SectionLabel>NEON GLOW</SectionLabel>
            <div className="grid grid-cols-6 gap-2">
              {availableColors.map((c) => (
                <button
                  key={c.color}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={selectedColor === c.color}
                  onClick={() => setSelectedColor(c.color)}
                  data-active={selectedColor === c.color}
                  className="swatch-tile h-11 w-full rounded-md relative overflow-hidden"
                >
                  <span
                    className="absolute inset-1.5 rounded-[4px]"
                    style={{
                      background: c.color,
                      boxShadow: `0 0 14px ${c.color}80, inset 0 0 14px ${c.color}40`,
                    }}
                  />
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="pt-5 mt-5 flex items-center gap-5">
          <button
            type="button"
            onClick={() => saveCharacter()}
            disabled={isSaving}
            className="bg-vice-gradient text-white text-[12px] tracking-[0.18em] font-bold uppercase px-6 py-3 rounded-md hover:brightness-110 active:scale-[0.98] transition shadow-[0_8px_30px_rgba(255,47,166,0.35)] flex items-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {isSaving ? "Saving…" : savedFlash ? "Saved!" : "Save Avatar"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="text-[12px] tracking-[0.18em] font-semibold uppercase text-white/70 hover:text-white transition flex items-center gap-2"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </aside>

      <aside className="absolute top-24 right-8 z-20 w-[320px] panel border border-white/8 rounded-xl p-5">
        <div className="flex items-center gap-3 text-[11px] tracking-[0.22em] font-semibold text-white/45 mb-4">
          <span>{gender === "male" ? "MALE" : "FEMALE"}</span>
          <span className="h-px flex-1 bg-white/10" />
          <span>PROFILE</span>
        </div>

        <div key={gender} className="animate-[fadeUp_320ms_ease-out]" style={{ ["--accent" as string]: accentColor } as React.CSSProperties}>
          <div className="text-center mb-1">
            <div className="text-[10px] tracking-[0.32em] text-white/45 mb-1.5">RANK</div>
            <div className="font-extrabold text-[24px] leading-none text-vice-gradient">
              {rankTitle.toUpperCase()}
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] tracking-[0.22em] font-semibold text-white/85">
              <Star className="w-3.5 h-3.5" style={{ color: accentColor, fill: accentColor }} />
              LEVEL {level}
            </div>
          </div>

          <div className="text-center text-[12px] text-white/65 mt-3 mb-1 font-medium tabular-nums">
            {xpCurrent.toLocaleString()} / {xpNeeded.toLocaleString()} XP
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden mb-1">
            <div
              className="h-full rounded-full bg-vice-gradient transition-all duration-500"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <p className="text-[10px] text-white/30 text-right mb-3 tabular-nums">
            {totalXp.toLocaleString()} total XP
          </p>

          {liveUser && (
            <div className="flex items-center justify-between rounded-md bg-white/4 border border-white/6 px-3 py-2 mb-4">
              <span className="text-[10px] tracking-[0.18em] text-white/40">VICE COINS</span>
              <span
                className="text-[14px] font-bold tabular-nums"
                style={{ color: accentColor }}
              >
                {(liveUser.coinBalance ?? 0).toLocaleString()} VC
              </span>
            </div>
          )}

          {liveUser && (
            <div className="grid grid-cols-3 gap-2 mb-5">
              {[
                { label: "REP", value: liveUser.reputation },
                { label: "INFL", value: liveUser.influence },
                { label: "CRED", value: liveUser.credibility },
              ].map((s) => (
                <div key={s.label} className="text-center p-2 rounded-md bg-white/4 border border-white/5">
                  <div className="text-[10px] tracking-[0.18em] text-white/40 mb-0.5">{s.label}</div>
                  <div className="text-[14px] font-bold text-white/85 tabular-nums">{s.value}</div>
                </div>
              ))}
            </div>
          )}

          {liveUser?.equippedBadge && (() => {
            const badge = BADGE_META[liveUser.equippedBadge] ?? { label: liveUser.equippedBadge, color: accentColor };
            return (
              <div className="flex items-center gap-3 rounded-md border px-3 py-2 mb-4" style={{ borderColor: `${badge.color}55`, background: `${badge.color}12` }}>
                <Shield className="w-4 h-4 shrink-0" style={{ color: badge.color }} />
                <div className="flex-1 leading-tight">
                  <div className="text-[10px] tracking-[0.18em] text-white/40">EQUIPPED BADGE</div>
                  <div className="text-[12px] font-semibold" style={{ color: badge.color }}>{badge.label}</div>
                </div>
              </div>
            );
          })()}

          <div className="text-[11px] tracking-[0.22em] font-semibold text-white/55 mb-3">
            ACTIVE BOOSTS
          </div>
          {activeBoosts.length === 0 ? (
            <p className="text-[11px] text-white/30 text-center py-2 mb-3">No active boosts</p>
          ) : (
            <div className="space-y-2 mb-3">
              {activeBoosts.map((b) => {
                const Icon = BOOST_ICONS[b.type] ?? BOOST_ICONS.default;
                const colors = BOOST_COLORS[b.type] ?? BOOST_COLORS.default;
                void tick;
                return (
                  <div
                    key={b.id}
                    className="flex items-center gap-3 rounded-md bg-white/4 border border-white/6 px-3 py-2.5"
                  >
                    <div className={`w-8 h-8 rounded-md grid place-items-center ${colors.bg} ${colors.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 leading-tight">
                      <div className="text-[12px] font-semibold text-white/90">{b.label}</div>
                      <div className="text-[10px] text-white/50">{b.desc}</div>
                    </div>
                    <div className="flex items-center gap-1 text-white/30">
                      <Clock className="w-2.5 h-2.5" />
                      <span className="text-[10px] tabular-nums">{fmtCountdown(b.expiresAt)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {liveUser && (
            <div className="flex items-center justify-center gap-4 pt-2 border-t border-white/6 text-[10px] text-white/30">
              <span className="tabular-nums">{liveUser.threadCount} threads</span>
              <span className="w-px h-3 bg-white/15" />
              <span className="tabular-nums">{liveUser.commentCount} comments</span>
              <span className="w-px h-3 bg-white/15" />
              <span className="tabular-nums">{liveUser.dailyStreak ?? 0}d streak</span>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
