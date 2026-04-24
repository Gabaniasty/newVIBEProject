import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { ArrowLeft, Zap, Flame, MessageSquare, Users, Shield, Star, TrendingUp, Clock, UserPlus, UserMinus } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { api } from "@/lib/api";
import { timeAgo, truncate } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";

const BADGE_META: Record<string, { label: string; color: string }> = {
  neon_frame: { label: "Neon Frame", color: "#ff3b8a" },
  gold_frame: { label: "Gold Frame", color: "#f2b23a" },
  vice_crown: { label: "Vice Crown", color: "#bf00ff" },
  countdown_badge: { label: "Countdown OG", color: "#ff6b00" },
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

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user: me } = useAuth();
  const [bio, setBio] = useState("");
  const [editing, setEditing] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["profile", id],
    queryFn: () => api.getUserProfile(id),
    enabled: !!id,
  });

  const { data: followStatus, refetch: refetchFollow } = useQuery({
    queryKey: ["follow", id],
    queryFn: () => api.getFollowStatus(id),
    enabled: !!id && !!me && me.id !== id,
  });

  const { mutate: doFollow } = useMutation({
    mutationFn: () => (followStatus?.isFollowing ? api.unfollowUser(id) : api.followUser(id)),
    onSuccess: () => refetchFollow(),
  });

  const { mutate: saveBio } = useMutation({
    mutationFn: () => api.saveCharacter({ bio }),
    onSuccess: () => setEditing(false),
  });

  useEffect(() => {
    if (data?.user && me?.id === data.user.id) {
      setBio(data.user.bio ?? "");
    }
  }, [data?.user.id, me?.id]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20">
          <div className="w-7 h-7 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !data) {
    return (
      <DashboardLayout>
        <div className="text-center py-20 text-white/30">User not found.</div>
      </DashboardLayout>
    );
  }

  const { user, crew, recentThreads, recentComments } = data;
  const isSelf = me?.id === user.id;
  const rank = getRankTitle(user.level);
  const floor = xpForLevel(user.level);
  const ceiling = xpForLevel(user.level + 1);
  const xpInLevel = user.xp - floor;
  const xpNeeded = ceiling - floor;
  const xpPct = Math.min(100, Math.round((xpInLevel / xpNeeded) * 100));

  const badge = user.equippedBadge ? BADGE_META[user.equippedBadge] : null;

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <Link href="/leaderboard">
          <span className="flex items-center gap-2 text-[12px] text-white/35 hover:text-white/70 transition cursor-pointer w-fit">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </span>
        </Link>

        <div className="panel border border-white/10 rounded-xl p-6">
          <div className="flex items-center gap-5">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-[22px] font-bold text-white shrink-0"
              style={{ background: `linear-gradient(135deg, ${user.neonColor}, #ff3b8a)` }}
            >
              {user.username.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-extrabold tracking-wider text-white">{user.username}</h1>
                <span className="text-[11px] text-white/40" title={user.gender}>
                  {user.gender === "female" ? "♀" : "♂"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[12px] text-white/55">
                <Star className="w-3 h-3" style={{ color: user.neonColor, fill: user.neonColor }} />
                <span className="font-semibold text-vice-gradient">{rank.toUpperCase()}</span>
                <span className="text-white/30">·</span>
                <span>Level {user.level}</span>
              </div>
              {crew && (
                <Link href={`/crews/${crew.crewId}`}>
                  <span className="inline-flex items-center gap-1.5 mt-2 cursor-pointer">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#ff3b8a]/10 text-[#ff3b8a] tracking-widest">
                      [{crew.tag}]
                    </span>
                    <span className="text-[11px] text-white/50 hover:text-white/80 transition">
                      {crew.name}
                    </span>
                    {crew.role !== "member" && (
                      <span className="text-[9px] uppercase text-white/30 tracking-widest">· {crew.role}</span>
                    )}
                  </span>
                </Link>
              )}
              {badge && (
                <div
                  className="inline-flex items-center gap-1.5 mt-2 px-2 py-0.5 rounded text-[10px] border"
                  style={{ borderColor: `${badge.color}55`, background: `${badge.color}12`, color: badge.color }}
                >
                  <Shield className="w-3 h-3" />
                  {badge.label}
                </div>
              )}
            </div>
            {!isSelf && me && (
              <button
                type="button"
                onClick={() => doFollow()}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold border transition ${
                  followStatus?.isFollowing
                    ? "border-white/15 text-white/70 hover:border-red-400/40 hover:text-red-400"
                    : "bg-[#ff3b8a] border-[#ff3b8a] text-white hover:bg-[#ff5099]"
                }`}
              >
                {followStatus?.isFollowing ? (
                  <>
                    <UserMinus className="w-3.5 h-3.5" /> Unfollow
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" /> Follow
                  </>
                )}
              </button>
            )}
          </div>

          {followStatus && (
            <p className="mt-3 text-[11px] text-white/45">
              <span className="text-white/75 font-semibold">{followStatus.followers}</span> followers ·{" "}
              <span className="text-white/75 font-semibold">{followStatus.following}</span> following
            </p>
          )}

          {(user.bio || isSelf) && (
            <div className="mt-4">
              {editing && isSelf ? (
                <div>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, 280))}
                    rows={3}
                    placeholder="Tell people about yourself…"
                    className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-[13px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff3b8a]/50"
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => saveBio()}
                      className="px-3 py-1.5 rounded-md text-[11px] font-bold uppercase text-white bg-[#ff3b8a]"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="text-[11px] text-white/45 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2 text-[13px] text-white/75">
                  <p className="flex-1">{user.bio ?? (isSelf ? <span className="text-white/35">Add a bio…</span> : "")}</p>
                  {isSelf && (
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="text-[11px] text-white/45 hover:text-white shrink-0"
                    >
                      Edit
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-5">
            <div className="flex justify-between text-[10px] text-white/30 mb-1.5">
              <span>{xpInLevel.toLocaleString()} / {xpNeeded.toLocaleString()} XP</span>
              <span>{user.xp.toLocaleString()} total</span>
            </div>
            <div className="h-2 rounded-full bg-white/6 overflow-hidden">
              <div
                className="h-full bg-vice-gradient rounded-full transition-all duration-700"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5">
            <Stat icon={Star} label="REPUTATION" value={user.reputation} />
            <Stat icon={TrendingUp} label="INFLUENCE" value={user.influence} />
            <Stat icon={Users} label="CREDIBILITY" value={user.credibility} />
          </div>

          <div className="grid grid-cols-4 gap-3 mt-3">
            <Stat icon={Flame} label="THREADS" value={user.threadCount} />
            <Stat icon={MessageSquare} label="COMMENTS" value={user.commentCount} />
            <Stat icon={Zap} label="UPVOTES" value={user.upvotesReceived} />
            <Stat icon={Clock} label="STREAK" value={`${user.dailyStreak}d`} />
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="text-[11px] tracking-[0.15em] uppercase text-white/35 font-bold">
            Recent Threads ({recentThreads.length})
          </h2>
          {recentThreads.length === 0 && (
            <p className="text-[12px] text-white/25 text-center py-4">No threads yet.</p>
          )}
          {recentThreads.map((t) => (
            <Link key={t.id} href={`/thread/${t.id}`}>
              <div className="panel border border-white/6 rounded-lg px-4 py-3 cursor-pointer hover:border-white/15 transition">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-white leading-snug">{t.title}</h3>
                  <div className="flex items-center gap-1 shrink-0 text-[11px] text-white/40">
                    <Zap className="w-3 h-3 text-[#f2b23a]" />
                    <span>{t.score}</span>
                  </div>
                </div>
                <p className="text-[11px] text-white/30 mt-1">
                  {t.category} · {t.commentCount} comments · {timeAgo(t.createdAt)}
                </p>
              </div>
            </Link>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="text-[11px] tracking-[0.15em] uppercase text-white/35 font-bold">
            Recent Comments ({recentComments.length})
          </h2>
          {recentComments.length === 0 && (
            <p className="text-[12px] text-white/25 text-center py-4">No comments yet.</p>
          )}
          {recentComments.map((c) => (
            <Link key={c.id} href={`/thread/${c.threadId}`}>
              <div className="panel border border-white/6 rounded-lg px-4 py-3 cursor-pointer hover:border-white/15 transition">
                <p className="text-[11px] text-white/35 mb-1">
                  On <span className="text-white/60 font-semibold">{c.threadTitle}</span> · {timeAgo(c.createdAt)}
                </p>
                <p className="text-[12px] text-white/70">{truncate(c.body, 200)}</p>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </DashboardLayout>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  value: number | string;
}) {
  return (
    <div className="bg-white/4 rounded-lg p-3 text-center">
      <Icon className="w-3.5 h-3.5 text-white/40 mx-auto mb-1" />
      <p className="text-[14px] font-bold text-white tabular-nums">{value}</p>
      <p className="text-[9px] text-white/35 tracking-widest uppercase mt-0.5">{label}</p>
    </div>
  );
}
