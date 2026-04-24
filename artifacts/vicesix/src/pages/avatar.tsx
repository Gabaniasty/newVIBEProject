import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Users,
  Moon,
  Star,
  Grid3x3,
  RefreshCcw,
  Save,
} from "lucide-react";
import heroImg from "@assets/ChatGPT_Image_Apr_23,_2026,_11_40_33_PM_1776989655009.png";
import {
  BodySlim,
  BodyAthletic,
  BodyAverage,
  BodyBulky,
  BodyHeavy,
  OutfitTrack,
  OutfitStreet,
  OutfitCasual,
  OutfitSuit,
  OutfitTactical,
  AccShades,
  AccChain,
  AccHat,
  AccWatch,
  AccBackpack,
} from "@/components/option-art";

type Option = {
  id: string;
  label: string;
  icon: React.ReactNode;
};

const ART_CLASS = "w-9 h-9";

const BODY_TYPES: Option[] = [
  { id: "b1", label: "Slim", icon: <BodySlim className={ART_CLASS} /> },
  { id: "b2", label: "Athletic", icon: <BodyAthletic className={ART_CLASS} /> },
  { id: "b3", label: "Average", icon: <BodyAverage className={ART_CLASS} /> },
  { id: "b4", label: "Bulky", icon: <BodyBulky className={ART_CLASS} /> },
  { id: "b5", label: "Heavy", icon: <BodyHeavy className={ART_CLASS} /> },
];

const OUTFITS: Option[] = [
  { id: "o1", label: "Vice Track", icon: <OutfitTrack className={ART_CLASS} /> },
  { id: "o2", label: "Street", icon: <OutfitStreet className={ART_CLASS} /> },
  { id: "o3", label: "Casual", icon: <OutfitCasual className={ART_CLASS} /> },
  { id: "o4", label: "Suit", icon: <OutfitSuit className={ART_CLASS} /> },
  { id: "o5", label: "Tactical", icon: <OutfitTactical className={ART_CLASS} /> },
];

const ACCESSORIES: Option[] = [
  { id: "a1", label: "Shades", icon: <AccShades className={ART_CLASS} /> },
  { id: "a2", label: "Chain", icon: <AccChain className={ART_CLASS} /> },
  { id: "a3", label: "Hat", icon: <AccHat className={ART_CLASS} /> },
  { id: "a4", label: "Watch", icon: <AccWatch className={ART_CLASS} /> },
  { id: "a5", label: "Backpack", icon: <AccBackpack className={ART_CLASS} /> },
];

const NEON_COLORS = [
  { id: "n1", color: "#ff2fa6", name: "Vice Pink" },
  { id: "n2", color: "#e7c64a", name: "Neon Gold" },
  { id: "n3", color: "#3ad26b", name: "Toxic Green" },
  { id: "n4", color: "#ff5b3a", name: "Sunset" },
  { id: "n5", color: "#3a8bd2", name: "Cobalt" },
  { id: "n6", color: "#6c4bd4", name: "Ultraviolet" },
];

const BODY_ART: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  b1: BodySlim, b2: BodyAthletic, b3: BodyAverage, b4: BodyBulky, b5: BodyHeavy,
};
const OUTFIT_ART: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  o1: OutfitTrack, o2: OutfitStreet, o3: OutfitCasual, o4: OutfitSuit, o5: OutfitTactical,
};
const ACC_ART: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  a1: AccShades, a2: AccChain, a3: AccHat, a4: AccWatch, a5: AccBackpack,
};

const BODY_LABELS: Record<string, string> = {
  b1: "Slim", b2: "Athletic", b3: "Average", b4: "Bulky", b5: "Heavy",
};
const OUTFIT_LABELS: Record<string, string> = {
  o1: "Vice Track", o2: "Street", o3: "Casual", o4: "Suit", o5: "Tactical",
};
const ACC_LABELS: Record<string, string> = {
  a1: "Shades", a2: "Chain", a3: "Hat", a4: "Watch", a5: "Backpack",
};

function AvatarStage({
  bodyId,
  outfitId,
  accessoryId,
  accent,
}: {
  bodyId: string;
  outfitId: string;
  accessoryId: string;
  accent: string;
}) {
  const Body = BODY_ART[bodyId];
  const Outfit = OUTFIT_ART[outfitId];
  const Accessory = ACC_ART[accessoryId];

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center pl-[420px] pr-[340px] pointer-events-none">
      <div className="relative flex flex-col items-center">
        {/* Pedestal glow */}
        <div
          className="absolute -bottom-6 w-[360px] h-[80px] rounded-[50%] blur-2xl opacity-70"
          style={{ background: `radial-gradient(closest-side, ${accent}cc, transparent)` }}
        />
        <div
          className="absolute inset-0 -m-10 rounded-[40px] opacity-40 blur-3xl"
          style={{ background: `radial-gradient(closest-side, ${accent}66, transparent)` }}
        />

        {/* Composite character */}
        <div className="relative" style={{ color: "#fff" }}>
          {/* Body silhouette */}
          <div
            className="relative"
            style={{ filter: `drop-shadow(0 0 18px ${accent}aa)` }}
          >
            <Body className="w-[420px] h-[420px]" />
          </div>

          {/* Outfit overlaid on torso */}
          <div
            className="absolute"
            style={{
              left: "50%",
              top: "32%",
              transform: "translate(-50%, 0)",
              width: "200px",
              height: "200px",
              color: accent,
              filter: `drop-shadow(0 0 14px ${accent}cc)`,
            }}
          >
            <Outfit className="w-full h-full" />
          </div>

          {/* Accessory positioned per type */}
          <div
            className="absolute"
            style={{
              ...accessoryPlacement(accessoryId),
              color: "#fff",
              filter: `drop-shadow(0 0 10px ${accent}cc)`,
            }}
          >
            <Accessory className="w-full h-full" />
          </div>
        </div>

        {/* Caption */}
        <div className="mt-10 text-center pointer-events-auto">
          <div className="text-[10px] tracking-[0.3em] text-white/45 mb-1.5">
            CURRENT BUILD
          </div>
          <div className="text-[13px] tracking-[0.18em] font-semibold text-white/85">
            {BODY_LABELS[bodyId]} ·{" "}
            <span style={{ color: accent }}>{OUTFIT_LABELS[outfitId]}</span> ·{" "}
            {ACC_LABELS[accessoryId]}
          </div>
        </div>
      </div>
    </div>
  );
}

function accessoryPlacement(id: string): React.CSSProperties {
  switch (id) {
    case "a1": // shades on face
      return { left: "50%", top: "11%", transform: "translate(-50%, 0)", width: 110, height: 110 };
    case "a2": // chain on neck
      return { left: "50%", top: "22%", transform: "translate(-50%, 0)", width: 130, height: 130 };
    case "a3": // hat on head
      return { left: "50%", top: "-2%", transform: "translate(-50%, 0)", width: 150, height: 150 };
    case "a4": // watch on side
      return { left: "70%", top: "55%", width: 80, height: 80 };
    case "a5": // backpack behind
      return { left: "65%", top: "30%", width: 130, height: 130, opacity: 0.85 };
    default:
      return {};
  }
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] tracking-[0.18em] font-semibold text-white/55 mb-3">
      {children}
    </div>
  );
}

function OptionTile({
  active,
  onClick,
  children,
  ariaLabel,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={active}
      onClick={onClick}
      data-active={active}
      className="swatch-tile group relative aspect-square w-full rounded-md flex items-center justify-center text-white/75 hover:text-white transition outline-none"
    >
      {children}
    </button>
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
  const [body, setBody] = useState("b5");
  const [outfit, setOutfit] = useState("o1");
  const [accessory, setAccessory] = useState("a1");
  const [neon, setNeon] = useState("n1");
  const [savedFlash, setSavedFlash] = useState(false);
  const [seconds, setSeconds] = useState(12 * 3600 + 45 * 60 + 22);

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

  const handleSave = () => {
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1400);
  };

  const handleReset = () => {
    setBody("b3");
    setOutfit("o3");
    setAccessory("a1");
    setNeon("n1");
  };

  return (
    <div
      className="relative h-screen w-screen overflow-hidden text-white"
      style={
        {
          // dynamic accent for glows
          ["--accent-rgb" as string]: accentColor,
        } as React.CSSProperties
      }
    >
      {/* Background image (blurred environment) */}
      <img
        src={heroImg}
        alt=""
        aria-hidden
        className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none scale-110 blur-2xl opacity-55"
        draggable={false}
      />
      {/* Vignettes & color wash */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/40 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-l from-black/85 via-black/30 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/80 pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-70"
        style={{
          background: `radial-gradient(55% 70% at 55% 55%, ${accentColor}33, transparent 60%), radial-gradient(50% 60% at 80% 70%, rgba(255,90,40,0.22), transparent 60%)`,
        }}
      />

      {/* Center avatar stage */}
      <AvatarStage
        bodyId={body}
        outfitId={outfit}
        accessoryId={accessory}
        accent={accentColor}
      />

      {/* Top bar */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-2">
          <span className="font-extrabold tracking-tight text-xl">
            VICE<span className="text-vice-gradient">SIX</span>
          </span>
        </div>
        <div className="flex items-center gap-5">
          <button
            type="button"
            aria-label="Notifications"
            className="relative w-9 h-9 rounded-full grid place-items-center text-white/80 hover:text-white hover:bg-white/8 transition"
          >
            <Bell className="w-[18px] h-[18px]" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#ff2fa6]" />
          </button>
          <div className="flex items-center gap-3">
            <span className="text-[11px] tracking-[0.18em] text-white/60 font-semibold">
              LVL <span className="text-white">12</span>
            </span>
            <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-[#ff2fa6]/70 vice-glow">
              <img
                src={heroImg}
                alt="profile"
                className="w-full h-full object-cover"
                style={{ objectPosition: "60% 18%", transform: "scale(2)" }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Left panel - Customization */}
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
          This is your digital you in Vice City. Customize your look,
          reps and style. You earn it, you wear it.
        </p>

        <div className="flex-1 overflow-y-auto scroll-thin pr-1 -mr-2 space-y-6">
          <section>
            <SectionLabel>BODY TYPE</SectionLabel>
            <div className="grid grid-cols-5 gap-2">
              {BODY_TYPES.map((o) => (
                <OptionTile
                  key={o.id}
                  ariaLabel={o.label}
                  active={body === o.id}
                  onClick={() => setBody(o.id)}
                >
                  {o.icon}
                </OptionTile>
              ))}
            </div>
          </section>

          <section>
            <SectionLabel>OUTFIT</SectionLabel>
            <div className="grid grid-cols-5 gap-2">
              {OUTFITS.map((o) => (
                <OptionTile
                  key={o.id}
                  ariaLabel={o.label}
                  active={outfit === o.id}
                  onClick={() => setOutfit(o.id)}
                >
                  {o.icon}
                </OptionTile>
              ))}
            </div>
          </section>

          <section>
            <SectionLabel>ACCESSORIES</SectionLabel>
            <div className="grid grid-cols-5 gap-2">
              {ACCESSORIES.map((o) => (
                <OptionTile
                  key={o.id}
                  ariaLabel={o.label}
                  active={accessory === o.id}
                  onClick={() => setAccessory(o.id)}
                >
                  {o.icon}
                </OptionTile>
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
            className="bg-vice-gradient text-white text-[12px] tracking-[0.18em] font-bold uppercase px-6 py-3 rounded-md hover:brightness-110 active:scale-[0.98] transition shadow-[0_8px_30px_rgba(255,47,166,0.35)] flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {savedFlash ? "Saved" : "Save Avatar"}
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

      {/* Right panel - Reputation */}
      <aside className="absolute top-28 right-8 z-20 w-[300px] panel border border-white/8 rounded-xl p-5">
        <div className="flex items-center gap-3 text-[11px] tracking-[0.22em] font-semibold text-white/45 mb-4">
          <span>REPUTATION</span>
          <span className="h-px flex-1 bg-white/10" />
          <span>REPUTATION</span>
        </div>

        <div className="text-center mb-2">
          <div className="font-extrabold text-[34px] leading-none text-vice-gradient inline-flex items-center gap-2">
            ICON
          </div>
          <div className="mt-1 inline-flex items-center justify-center w-7 h-7">
            <Star className="w-5 h-5 text-[#ff2fa6] fill-[#ff2fa6]" />
          </div>
        </div>

        <div className="text-center text-[12px] text-white/65 mb-3 font-medium tabular-nums">
          8,450 / 10,000 XP
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden mb-6">
          <div
            className="h-full rounded-full bg-vice-gradient"
            style={{ width: "84.5%" }}
          />
        </div>

        <div className="text-[11px] tracking-[0.22em] font-semibold text-white/55 mb-3">
          STATS
        </div>
        <div className="space-y-3 mb-6">
          <StatBar label="STRENGTH" value={72} />
          <StatBar label="CREATIVITY" value={88} />
          <StatBar label="FOCUS" value={65} />
        </div>

        <div className="text-[11px] tracking-[0.22em] font-semibold text-white/55 mb-3">
          ACTIVE BOOSTS
        </div>
        <div className="space-y-2 mb-3">
          <div className="flex items-center gap-3 rounded-md bg-white/4 border border-white/6 px-3 py-2.5">
            <div className="w-8 h-8 rounded-md grid place-items-center bg-[#ff2fa6]/15 text-[#ff8ec8]">
              <Moon className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="text-[12.5px] font-semibold text-white/90">Night Owl</div>
              <div className="text-[11px] text-white/55">+10% XP (Evenings)</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md bg-white/4 border border-white/6 px-3 py-2.5">
            <div className="w-8 h-8 rounded-md grid place-items-center bg-[#ff7a3d]/15 text-[#ffb38c]">
              <Users className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="text-[12.5px] font-semibold text-white/90">Crew Bonus</div>
              <div className="text-[11px] text-white/55">+5% Gold Earned</div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-white/45 text-center pt-2 border-t border-white/6">
          Boosts refresh in{" "}
          <span className="text-white/80 font-semibold tabular-nums">
            {fmtCountdown(seconds)}
          </span>
        </div>
      </aside>
    </div>
  );
}
