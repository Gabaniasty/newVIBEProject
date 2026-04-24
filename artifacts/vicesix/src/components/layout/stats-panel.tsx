import { Star, Moon, Users, Sun, Sparkles, Flame } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

type StatDef = { label: string; value: number };
type BoostDef = {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconBg: string;
  iconColor: string;
  title: string;
  desc: string;
};

const PROFILES = {
  male: {
    codename: "VICE KING",
    rank: "ICON",
    stats: [
      { label: "STRENGTH", value: 82 },
      { label: "CREATIVITY", value: 71 },
      { label: "FOCUS", value: 78 },
    ] as StatDef[],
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
    ] as BoostDef[],
  },
  female: {
    codename: "BEIGE MUSE",
    rank: "MUSE",
    stats: [
      { label: "AGILITY", value: 88 },
      { label: "STYLE", value: 92 },
      { label: "CHARISMA", value: 84 },
    ] as StatDef[],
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
    ] as BoostDef[],
  },
} as const;

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="tracking-[0.15em] text-white/50 font-medium">
          {label}
        </span>
        <span className="text-white/80 font-semibold tabular-nums">{value}</span>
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

export default function StatsPanel() {
  const { user } = useAuth();
  if (!user) return null;

  const gender = (user.gender as "male" | "female") ?? "male";
  const profile = PROFILES[gender];
  const xpMax = user.level * 1000;
  const xpPct = Math.min(100, Math.round((user.xp / xpMax) * 100));
  const neonColor = user.neonColor ?? "#ff2fa6";

  return (
    <aside className="w-[290px] shrink-0 panel border-l border-white/8 overflow-y-auto scroll-thin">
      <div className="p-5">
        <div className="flex items-center gap-2 text-[11px] tracking-[0.2em] font-semibold text-white/40 mb-4">
          <span>{gender.toUpperCase()}</span>
          <span className="h-px flex-1 bg-white/10" />
          <span>PROFILE</span>
        </div>

        <div className="text-center mb-4">
          <div className="text-[10px] tracking-[0.3em] text-white/40 mb-1">
            CODENAME
          </div>
          <div
            className="font-extrabold text-[24px] leading-none"
            style={{
              background: "linear-gradient(90deg,#ff2fa6,#ff6a3d)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {profile.codename}
          </div>
          <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] font-semibold text-white/80">
            <Star
              className="w-3 h-3"
              style={{ color: neonColor, fill: neonColor }}
            />
            {profile.rank}
          </div>
        </div>

        <div className="text-center text-[12px] text-white/60 mb-1 font-medium tabular-nums">
          {user.xp.toLocaleString()} / {xpMax.toLocaleString()} XP
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden mb-5">
          <div
            className="h-full rounded-full bg-vice-gradient"
            style={{ width: `${xpPct}%` }}
          />
        </div>

        <div className="text-[11px] tracking-[0.2em] font-semibold text-white/45 mb-3">
          STATS
        </div>
        <div className="space-y-2.5 mb-5">
          {profile.stats.map((s) => (
            <StatBar key={s.label} label={s.label} value={s.value} />
          ))}
        </div>

        <div className="text-[11px] tracking-[0.2em] font-semibold text-white/45 mb-3">
          ACTIVE BOOSTS
        </div>
        <div className="space-y-2">
          {profile.boosts.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="flex items-start gap-3 p-3 rounded-lg bg-white/4 border border-white/5"
              >
                <div
                  className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${b.iconBg}`}
                >
                  <Icon className={`w-3.5 h-3.5 ${b.iconColor}`} />
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-white/90">
                    {b.title}
                  </p>
                  <p className="text-[11px] text-white/45">{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <a
          href="/avatar"
          className="mt-4 flex items-center justify-center w-full py-2.5 rounded-md border border-white/10 text-[11px] tracking-[0.18em] font-semibold text-white/55 hover:text-white/80 hover:border-white/20 transition uppercase"
        >
          Customize Avatar
        </a>
      </div>
    </aside>
  );
}
