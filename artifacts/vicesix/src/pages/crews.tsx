import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Users, Plus, Zap, Crown } from "lucide-react";
import { api, type Crew } from "@/lib/api";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useAuth } from "@/contexts/auth-context";

function CreateCrewModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => api.createCrew({ name, tag: tag.toUpperCase(), description: desc }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crews"] });
      queryClient.invalidateQueries({ queryKey: ["myCrew"] });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="panel border border-white/10 rounded-xl p-6 w-full max-w-md space-y-5">
        <h2 className="text-lg font-bold tracking-widest uppercase text-vice-gradient">
          Found a Crew
        </h2>

        <div className="space-y-3">
          <div>
            <label className="text-[11px] tracking-widest text-white/40 uppercase block mb-1">
              Crew Name
            </label>
            <input
              className="w-full bg-white/6 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-[#ff3b8a]/60 transition"
              placeholder="Vice Syndicate"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
            />
          </div>

          <div>
            <label className="text-[11px] tracking-widest text-white/40 uppercase block mb-1">
              Tag (2–5 chars)
            </label>
            <input
              className="w-full bg-white/6 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-[#ff3b8a]/60 transition uppercase"
              placeholder="VSX"
              value={tag}
              onChange={(e) => setTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              maxLength={5}
            />
          </div>

          <div>
            <label className="text-[11px] tracking-widest text-white/40 uppercase block mb-1">
              Description (optional)
            </label>
            <textarea
              className="w-full bg-white/6 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-[#ff3b8a]/60 transition resize-none"
              placeholder="Rule the streets..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={2}
              maxLength={200}
            />
          </div>
        </div>

        {error && (
          <p className="text-[12px] text-red-400">{error}</p>
        )}

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[12px] font-semibold tracking-widest text-white/40 hover:text-white/70 transition uppercase"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !name.trim() || tag.length < 2}
            className="px-5 py-2 rounded-lg text-[12px] font-bold tracking-widest uppercase bg-vice-gradient text-white disabled:opacity-40 transition"
          >
            {mutation.isPending ? "Creating..." : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CrewCard({ crew, myCrew }: { crew: Crew; myCrew: Crew | null | undefined }) {
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  const joinMutation = useMutation({
    mutationFn: () => api.joinCrew(crew.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crews"] });
      queryClient.invalidateQueries({ queryKey: ["myCrew"] });
    },
  });

  const isMine = myCrew?.id === crew.id;

  return (
    <div className="panel border border-white/8 rounded-xl p-5 space-y-3 hover:border-white/15 transition">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-[0.15em] text-[#ff3b8a] bg-[#ff3b8a]/10 px-2 py-0.5 rounded">
              [{crew.tag}]
            </span>
            {isMine && (
              <Crown className="w-3 h-3 text-[#f2b23a]" />
            )}
          </div>
          <h3 className="font-bold text-white mt-1.5 truncate">{crew.name}</h3>
          {crew.description && (
            <p className="text-[12px] text-white/40 mt-0.5 line-clamp-1">{crew.description}</p>
          )}
        </div>

        {!isMine && !myCrew && (
          <button
            type="button"
            onClick={() => joinMutation.mutate()}
            disabled={joinMutation.isPending}
            className="shrink-0 px-4 py-1.5 rounded-lg text-[11px] font-bold tracking-widest uppercase border border-[#ff3b8a]/40 text-[#ff3b8a] hover:bg-[#ff3b8a]/10 disabled:opacity-40 transition"
          >
            {joinMutation.isPending ? "..." : "Join"}
          </button>
        )}

        {isMine && (
          <button
            type="button"
            onClick={() => navigate(`/crews/${crew.id}`)}
            className="shrink-0 px-4 py-1.5 rounded-lg text-[11px] font-bold tracking-widest uppercase border border-white/15 text-white/60 hover:text-white hover:border-white/30 transition"
          >
            View
          </button>
        )}
      </div>

      <div className="flex items-center gap-4 text-[11px] text-white/35">
        <div className="flex items-center gap-1.5">
          <Users className="w-3 h-3" />
          <span>{crew.memberCount} members</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Zap className="w-3 h-3 text-[#f2b23a]" />
          <span>{crew.crewXp.toLocaleString()} XP</span>
        </div>
      </div>

      <div>
        <div className="h-1 rounded-full bg-white/6 overflow-hidden">
          <div
            className="h-full bg-vice-gradient rounded-full"
            style={{ width: `${Math.min(100, (crew.crewXp / 5000) * 100)}%` }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate(`/crews/${crew.id}`)}
        className="text-[11px] text-white/30 hover:text-white/60 transition"
      >
        View crew →
      </button>
    </div>
  );
}

export default function CrewsPage() {
  const { user } = useAuth();
  const [showCreate, setShowCreate] = useState(false);

  const { data: crewsData, isLoading } = useQuery({
    queryKey: ["crews"],
    queryFn: api.getCrews,
    staleTime: 10000,
    enabled: !!user,
  });

  const { data: myCrewData } = useQuery({
    queryKey: ["myCrew"],
    queryFn: api.getMyCrew,
    staleTime: 10000,
    enabled: !!user,
  });

  const crews = crewsData?.crews ?? [];
  const myCrew = myCrewData?.crew ?? null;

  return (
    <DashboardLayout>
      {showCreate && <CreateCrewModal onClose={() => setShowCreate(false)} />}

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-widest uppercase text-vice-gradient">
              Crews
            </h1>
            <p className="text-[12px] text-white/35 mt-1 tracking-wide">
              {crews.length} active crew{crews.length !== 1 ? "s" : ""} — join or found your own
            </p>
          </div>

          {!myCrew && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-vice-gradient text-white text-[12px] font-bold tracking-widest uppercase"
            >
              <Plus className="w-4 h-4" />
              Found Crew
            </button>
          )}
        </div>

        {myCrew && (
          <div className="p-4 rounded-xl border border-[#ff3b8a]/20 bg-[#ff3b8a]/5 text-[12px] text-white/50">
            You are a member of{" "}
            <span className="text-[#ff3b8a] font-bold">[{myCrew.tag}] {myCrew.name}</span>.
            Leave your crew to join another.
          </div>
        )}

        {isLoading && (
          <div className="flex justify-center py-16">
            <div className="w-6 h-6 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
          </div>
        )}

        {!isLoading && crews.length === 0 && (
          <div className="text-center py-20 text-white/25 text-sm">
            No crews yet — be the first to found one.
          </div>
        )}

        <div className="space-y-4">
          {crews.map((crew) => (
            <CrewCard key={crew.id} crew={crew} myCrew={myCrew} />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
