import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { Users, Zap, ArrowLeft, Crown, Shield, MessageSquare, Trophy, Plus } from "lucide-react";
import { api } from "@/lib/api";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useAuth } from "@/contexts/auth-context";
import CreateThreadModal from "@/components/forum/create-thread-modal";

function roleIcon(role: string) {
  if (role === "owner") return <Crown className="w-3 h-3 text-[#e7c64a]" />;
  if (role === "officer") return <Shield className="w-3 h-3 text-[#ff9f43]" />;
  return null;
}

export default function CrewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [postOpen, setPostOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["crew", id],
    queryFn: () => api.getCrew(id),
    enabled: !!id,
  });

  const { data: myCrewData } = useQuery({
    queryKey: ["myCrew"],
    queryFn: api.getMyCrew,
    staleTime: 10000,
    enabled: !!user,
  });

  const leaveMutation = useMutation({
    mutationFn: () => api.leaveCrew(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crew", id] });
      queryClient.invalidateQueries({ queryKey: ["myCrew"] });
      queryClient.invalidateQueries({ queryKey: ["crews"] });
      navigate("/crews");
    },
  });

  const joinMutation = useMutation({
    mutationFn: () => api.joinCrew(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crew", id] });
      queryClient.invalidateQueries({ queryKey: ["myCrew"] });
      queryClient.invalidateQueries({ queryKey: ["crews"] });
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20">
          <div className="w-7 h-7 rounded-full border-2 border-[#ff2fa6] border-t-transparent animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !data) {
    return (
      <DashboardLayout>
        <div className="text-center py-20 text-white/30">Crew not found.</div>
      </DashboardLayout>
    );
  }

  const { crew, members } = data;
  const isMember = data.isMember ?? (myCrewData?.crew?.id === crew.id);
  const canJoin = !myCrewData?.crew;
  const xpCapacity = 10000;
  const xpPct = Math.min(100, Math.round((crew.crewXp / xpCapacity) * 100));

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
        <button
          type="button"
          onClick={() => navigate("/crews")}
          className="flex items-center gap-2 text-[12px] text-white/35 hover:text-white/70 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Crews
        </button>

        <div className="panel border border-white/10 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[12px] font-bold tracking-[0.15em] text-[#ff2fa6] bg-[#ff2fa6]/10 px-2.5 py-1 rounded">
                  [{crew.tag}]
                </span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-wider text-white">{crew.name}</h1>
              {crew.description && (
                <p className="text-[13px] text-white/40 mt-1">{crew.description}</p>
              )}
            </div>

            <div>
              {isMember ? (
                <button
                  type="button"
                  onClick={() => leaveMutation.mutate()}
                  disabled={leaveMutation.isPending}
                  className="px-4 py-2 rounded-lg text-[11px] font-bold tracking-widest uppercase border border-red-500/30 text-red-400 hover:bg-red-500/10 disabled:opacity-40 transition"
                >
                  {leaveMutation.isPending ? "..." : "Leave"}
                </button>
              ) : canJoin ? (
                <button
                  type="button"
                  onClick={() => joinMutation.mutate()}
                  disabled={joinMutation.isPending}
                  className="px-4 py-2 rounded-lg text-[11px] font-bold tracking-widest uppercase bg-vice-gradient text-white disabled:opacity-40 transition"
                >
                  {joinMutation.isPending ? "..." : "Join Crew"}
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-white/4 rounded-lg p-3">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Users className="w-3.5 h-3.5 text-white/40" />
              </div>
              <p className="text-xl font-bold text-white">{members.length}</p>
              <p className="text-[10px] text-white/35 tracking-widest uppercase mt-0.5">Members</p>
            </div>
            <div className="bg-white/4 rounded-lg p-3">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Zap className="w-3.5 h-3.5 text-[#e7c64a]" />
              </div>
              <p className="text-xl font-bold text-white">{crew.crewXp.toLocaleString()}</p>
              <p className="text-[10px] text-white/35 tracking-widest uppercase mt-0.5">Crew XP</p>
            </div>
            <div className="bg-white/4 rounded-lg p-3">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Trophy className="w-3.5 h-3.5 text-[#ff2fa6]" />
              </div>
              <p className="text-xl font-bold text-white">#{crew.rank ?? "—"}</p>
              <p className="text-[10px] text-white/35 tracking-widest uppercase mt-0.5">Rank</p>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[10px] text-white/30 mb-1.5">
              <span className="tracking-widest uppercase">Crew Progression</span>
              <span>{crew.crewXp.toLocaleString()} / {xpCapacity.toLocaleString()}</span>
            </div>
            <div className="h-2 rounded-full bg-white/6 overflow-hidden">
              <div
                className="h-full bg-vice-gradient rounded-full transition-all duration-700"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {isMember && (
          <>
            <CreateThreadModal
              open={postOpen}
              onClose={() => {
                setPostOpen(false);
                queryClient.invalidateQueries({ queryKey: ["crew", id] });
              }}
              queryKey={["crew", id]}
              crewId={id}
            />
          </>
        )}

        {isMember && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-white/35" />
                <h2 className="text-[11px] tracking-[0.15em] uppercase text-white/35 font-bold">
                  Crew Subforum ({(data.threads ?? []).length})
                </h2>
              </div>
              <button
                onClick={() => setPostOpen(true)}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#ff2fa6] hover:text-white transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Post
              </button>
            </div>
            {(!data.threads || data.threads.length === 0) && (
              <p className="text-[12px] text-white/25 text-center py-4">
                No crew threads yet. Be the first to post!
              </p>
            )}
            {data.threads && data.threads.length > 0 && (
              <>
                {data.threads.map((thread) => (
                  <Link key={thread.id} href={`/thread/${thread.id}`}>
                    <div
                      className="panel border border-white/6 rounded-lg px-4 py-3 space-y-1 cursor-pointer hover:border-white/15 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[13px] font-semibold text-white leading-snug">{thread.title}</h3>
                        <div className="flex items-center gap-1 shrink-0 text-[11px] text-white/40">
                          <Zap className="w-3 h-3 text-[#e7c64a]" />
                          <span>{thread.score}</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-white/30">
                        by {thread.authorUsername} · {thread.commentCount} comments
                      </p>
                    </div>
                  </Link>
                ))}
              </>
            )}
          </div>
        )}

        <div className="space-y-3">
          <h2 className="text-[11px] tracking-[0.15em] uppercase text-white/35 font-bold">
            Members ({members.length})
          </h2>
          {members.map((member, idx) => (
            <Link key={member.userId} href={`/profile/${member.userId}`}>
              <div className="panel border border-white/8 rounded-lg px-4 py-3 flex items-center gap-3 cursor-pointer hover:border-white/15 transition">
                <span className="text-[11px] text-white/25 w-6 text-right shrink-0">
                  {idx + 1}
                </span>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${member.neonColor ?? "#ff2fa6"}, #ff7a3d)`,
                  }}
                >
                  {member.username.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-semibold text-white truncate">
                      {member.username}
                    </span>
                    {roleIcon(member.role)}
                  </div>
                  <span className="text-[10px] text-white/35">L{member.level}</span>
                </div>
                <div className="text-right">
                  <p className="text-[12px] font-bold text-white">{member.xp.toLocaleString()}</p>
                  <p className="text-[9px] text-white/30 tracking-widest uppercase">XP</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
