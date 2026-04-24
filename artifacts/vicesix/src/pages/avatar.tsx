import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Moon,
  Star,
  Grid3x3,
  RefreshCcw,
  Save,
  Sun,
  Sparkles,
  Flame,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import heroImg from "@assets/ChatGPT_Image_Apr_23,_2026,_11_40_33_PM_1776989655009.png";
import Avatar3D from "@/components/avatar3d";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";

type Gender = "male" | "female";

const GENDERS: { id: Gender; label: string }[] = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
];

type Boost = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconBg: string;
  iconColor: string;
  title: string;
  desc: string;
};

type Profile = {
  codename: string;
  rank: string;
  xp: number;
  xpMax: number;
  stats: { label: string; value: number }[];
  boosts: Boost[];
};

const PROFILES: Record<Gender, Profile> = {
  male: {
    codename: "VICE KING",
    rank: "ICON",
    xp: 8450,
    xpMax: 10000,
    stats: [
      { label: "STRENGTH", value: 82 },
      { label: "CREATIVITY", value: 71 },
      { label: "FOCUS", value: 78 },
    ],
    boosts: [
      {
        icon: Moon,
        iconBg: "bg-[#ff2fa6]/15",
        iconColor: "text-[#ff8ec8]",
        title: "Night Owl",
        desc: "+10% XP (Evenings)",
      },
      {
        icon: Users,
        iconBg: "bg-[#ff7a3d]/15",
        iconColor: "text-[#ffb38c]",
        title: "Crew Bonus",
        desc: "+5% Gold Earned",
      },
    ],
  },
  female: {
    codename: "BEIGE MUSE",
    rank: "MUSE",
    xp: 9120,
    xpMax: 10000,
    stats: [
      { label: "AGILITY", value: 88 },
      { label: "STYLE", value: 92 },
      { label: "CHARISMA", value: 84 },
    ],
    boosts: [
      {
        icon: Sun,
        iconBg: "bg-[#e7c64a]/15",
        iconColor: "text-[#ffd76b]",
        title: "Golden Hour",
        desc: "+12% XP (Daytime)",
      },
      {
        icon: Sparkles,
        iconBg: "bg-[#ff2fa6]/15",
        iconColor: "text-[#ff8ec8]",
        title: "Trendsetter",
        desc: "+8% Style Drops",
      },
      {
        icon: Flame,
        iconBg: "bg-[#ff7a3d]/15",
        iconColor: "text-[#ffb38c]",
        title: "Solo Run",
        desc: "+6% Gold Solo",
      },
    ],
  },
};

const NEON_COLORS = [
  { id: "n1", color: "#ff2fa6", name: "Vice Pink" },
  { id: "n2", color: "#e7c64a", name: "Neon Gold" },
  { id: "n3", color: "#3ad26b", name: "Toxic Green" },
  { id: "n4", color: "#ff5b3a", name: "Sunset" },
  { id: "n5", color: "#3a8bd2", name: "Cobalt" },
  { id: "n6", color: "#6c4bd4", name: "Ultraviolet" },
];

function AvatarStage({
  gender,
  accent,
}: {
  gender: Gender;
  accent: string;
}) {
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

        <div
          className="relative pointer-events-auto"
          style={{ width: 640, height: 760 }}
        >
          <Avatar3D accent={accent} gender={gender} />
        </div>

        <div className="mt-6 text-center pointer-events-auto">
          <div className="text-[10px] tracking-[0.3em] text-white/45 mb-1.5">
            CURRENT BUILD
          </div>
          <div
            className="text-[13px] tracking-[0.18em] font-semibold"
            style={{ color: accent }}
          >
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
      style={
        active
          ? {
              boxShadow: `inset 0 0 0 1px ${accent}aa, 0 0 24px ${accent}33`,
            }
          : undefined
      }
    >
      <GenderIcon variant={variant} active={active} accent={accent} />
      <span className="text-[12px] tracking-[0.18em] font-semibold uppercase">
        {label}
      </span>
    </button>
  );
}

function GenderIcon({
  variant,
  active,
  accent,
}: {
  variant: Gender;
  active: boolean;
  accent: string;
}) {
  const stroke = active ? accent : "rgba(255,255,255,0.7)";
  if (variant === "male") {
    return (
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="11" r="5.5" stroke={stroke} strokeWidth="2" />
        <path
          d="M9 33c0-6 5-10 11-10s11 4 11 10"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M14 33v-3M26 33v-3"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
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

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1.5">
        <span className="tracking-[0.18em] text-white/55 font-medium">{label}</span>
        <span className="text-white/85 font-semibold tabular-nums">{value}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
        <div
          className="h-full rounded-full bg-vice-gradient transition-all duration-500"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function fmtCountdown(totalSec: number) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function AvatarPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();

  const [gender, setGender] = useState<Gender>((user?.gender as Gender) ?? "male");
  const [neon, setNeon] = useState(
    () => NEON_COLORS.find((c) => c.color === user?.neonColor)?.id ?? "n1"
  );
  const [savedFlash, setSavedFlash] = useState(false);
  const [seconds, setSeconds] = useState(12 * 3600 + 45 * 60 + 22);

  useEffect(() => {
    if (user) {
      setGender((user.gender as Gender) ?? "male");
      const found = NEON_COLORS.find((c) => c.color === user.neonColor);
      if (found) setNeon(found.id);
    }
  }, [user?.id]);

  useEffect(() => {
    const t = setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const accentColor = useMemo(
    () => NEON_COLORS.find((c) => c.id === neon)?.color ?? "#ff2fa6",
    [neon]
  );

  const profile = PROFILES[gender];

  const { mutate: saveCharacter, isPending: isSaving } = useMutation({
    mutationFn: () =>
      api.saveCharacter({ gender, neonColor: accentColor }),
    onSuccess: ({ user: updated }) => {
      queryClient.setQueryData(["me"], updated);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1400);
    },
  });

  const handleSave = () => {
    saveCharacter();
  };

  const handleReset = () => {
    setGender((user?.gender as Gender) ?? "male");
    const found = NEON_COLORS.find((c) => c.color === user?.neonColor);
    setNeon(found?.id ?? "n1");
  };

  return (
    <div
      className="relative h-screen w-screen overflow-hidden text-white"
      style={
        {
          ["--accent-rgb" as string]: accentColor,
        } as React.CSSProperties
      }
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
            <span className="text-[12px] tracking-[0.12em] text-white/55">
              {user.username}
            </span>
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
          This is your digital you in Vice City. Pick your character
          and accent — own your style.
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
              {NEON_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={neon === c.id}
                  onClick={() => setNeon(c.id)}
                  data-active={neon === c.id}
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
            onClick={handleSave}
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

        <div
          key={gender}
          className="animate-[fadeUp_320ms_ease-out]"
          style={
            { ["--accent" as string]: accentColor } as React.CSSProperties
          }
        >
          <div className="text-center mb-1">
            <div className="text-[10px] tracking-[0.32em] text-white/45 mb-1.5">
              CODENAME
            </div>
            <div className="font-extrabold text-[28px] leading-none text-vice-gradient">
              {profile.codename}
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] tracking-[0.22em] font-semibold text-white/85">
              <Star
                className="w-3.5 h-3.5"
                style={{ color: accentColor, fill: accentColor }}
              />
              {profile.rank}
            </div>
          </div>

          <div className="text-center text-[12px] text-white/65 mt-3 mb-2 font-medium tabular-nums">
            {profile.xp.toLocaleString()} / {profile.xpMax.toLocaleString()} XP
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden mb-6">
            <div
              className="h-full rounded-full bg-vice-gradient transition-all duration-500"
              style={{ width: `${(profile.xp / profile.xpMax) * 100}%` }}
            />
          </div>

          <div className="text-[11px] tracking-[0.22em] font-semibold text-white/55 mb-3">
            STATS
          </div>
          <div className="space-y-3 mb-6">
            {profile.stats.map((s) => (
              <StatBar key={s.label} label={s.label} value={s.value} />
            ))}
          </div>

          <div className="text-[11px] tracking-[0.22em] font-semibold text-white/55 mb-3">
            ACTIVE BOOSTS
          </div>
          <div className="space-y-2 mb-3">
            {profile.boosts.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  className="flex items-center gap-3 rounded-md bg-white/4 border border-white/6 px-3 py-2.5"
                >
                  <div
                    className={`w-8 h-8 rounded-md grid place-items-center ${b.iconBg} ${b.iconColor}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[12.5px] font-semibold text-white/90">
                      {b.title}
                    </div>
                    <div className="text-[11px] text-white/55">{b.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-white/45 text-center pt-2 border-t border-white/6">
            Boosts refresh in{" "}
            <span className="text-white/80 font-semibold tabular-nums">
              {fmtCountdown(seconds)}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
