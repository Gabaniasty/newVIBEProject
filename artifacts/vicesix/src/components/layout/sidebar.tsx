import { useLocation, Link } from "wouter";
import { Flame, Users, Trophy, User, Zap, Target, ShoppingBag, Calendar, Bookmark, Bell, Search, Shield } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

type NavItem = {
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  href: string;
  disabled?: boolean;
  modOnly?: boolean;
};

const NAV: NavItem[] = [
  { label: "Feed", icon: Flame, href: "/dashboard" },
  { label: "Search", icon: Search, href: "/search" },
  { label: "Bookmarks", icon: Bookmark, href: "/bookmarks" },
  { label: "Notifications", icon: Bell, href: "/notifications" },
  { label: "Crews", icon: Users, href: "/crews" },
  { label: "Missions", icon: Target, href: "/missions" },
  { label: "Events", icon: Calendar, href: "/events" },
  { label: "Store", icon: ShoppingBag, href: "/store" },
  { label: "Leaderboard", icon: Trophy, href: "/leaderboard" },
  { label: "Profile", icon: User, href: "/avatar" },
  { label: "Mod Panel", icon: Shield, href: "/mod", modOnly: true },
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

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  const className = [
    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium tracking-wide transition-all",
    item.disabled
      ? "text-white/25 cursor-not-allowed select-none"
      : active
        ? "bg-white/8 text-white"
        : "text-white/55 hover:text-white/90 hover:bg-white/5",
  ].join(" ");

  const content = (
    <>
      <Icon
        className="w-4 h-4 shrink-0"
        style={active ? { color: "#ff3b8a" } : undefined}
      />
      {item.label}
      {item.disabled && (
        <span className="ml-auto text-[10px] tracking-[0.1em] text-white/25 font-normal">
          SOON
        </span>
      )}
    </>
  );

  if (item.disabled) {
    return (
      <span className={className} aria-disabled="true">
        {content}
      </span>
    );
  }

  return (
    <Link href={item.href} className={className}>
      {content}
    </Link>
  );
}

export default function Sidebar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const { data: liveUser } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.getMe().then((r) => r.user),
    refetchInterval: 30000,
    staleTime: 0,
    enabled: !!user,
  });

  const { data: crewData } = useQuery({
    queryKey: ["myCrew"],
    queryFn: api.getMyCrew,
    staleTime: 30000,
    enabled: !!user,
  });

  const role = liveUser?.role ?? user?.role ?? "user";
  const visibleNav = NAV.filter((n) => !n.modOnly || role === "moderator" || role === "admin");

  const level = liveUser?.level ?? 1;
  const xp = liveUser?.xp ?? 0;
  const floor = xpForLevel(level);
  const ceiling = xpForLevel(level + 1);
  const xpPct = Math.min(100, Math.round(((xp - floor) / (ceiling - floor)) * 100));
  const rankTitle = getRankTitle(level);

  return (
    <aside className="w-[220px] shrink-0 hidden md:flex flex-col bg-[#0e1117] border-r border-white/8 overflow-hidden">
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scroll-thin">
        {visibleNav.map((item) => (
          <NavLink
            key={item.label}
            item={item}
            active={!item.disabled && location === item.href}
          />
        ))}
      </nav>

      {liveUser && (
        <div className="border-t border-white/5 px-4 py-4 space-y-3">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
              style={{ background: liveUser.neonColor ?? "#ff3b8a" }}
            >
              {liveUser.username.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-white truncate">
                {liveUser.username}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Zap className="w-2.5 h-2.5 text-[#f2b23a]" />
                <span className="text-[10px] text-white/45 font-medium tracking-wide">
                  {rankTitle} · L{level}
                </span>
              </div>
              {crewData?.crew && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[9px] tracking-[0.12em] font-bold px-1.5 py-0.5 rounded bg-white/8 text-[#ff3b8a]">
                    [{crewData.crew.tag}]
                  </span>
                  {crewData.crew.rank && (
                    <span className="text-[9px] text-white/25">
                      #{crewData.crew.rank}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="h-1 w-full rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#ff3b8a] transition-all duration-700"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <p className="text-[10px] text-white/30 mt-1 text-right">
              {xp.toLocaleString()} XP
            </p>
          </div>

          <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-white/4 border border-white/6">
            <div className="flex items-center gap-1.5">
              <span className="text-[#f2b23a] text-[13px]">◈</span>
              <span className="text-[11px] text-white/45 font-medium">Vice Coins</span>
            </div>
            <span className="text-[12px] font-bold text-white">
              {(liveUser.coinBalance ?? 0).toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="text-[11px] tracking-[0.12em] text-white/30 hover:text-white/60 transition w-full text-left font-medium uppercase"
          >
            Sign Out
          </button>
        </div>
      )}
    </aside>
  );
}
