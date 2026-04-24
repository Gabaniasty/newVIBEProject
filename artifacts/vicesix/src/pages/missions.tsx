import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Target, CheckCircle, Clock, Zap } from "lucide-react";
import { api, type Mission } from "@/lib/api";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";

function countdown(resetAt: string): string {
  const diff = Math.max(0, new Date(resetAt).getTime() - Date.now());
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 24) {
    const d = Math.floor(h / 24);
    return `${d}d ${h % 24}h`;
  }
  return `${h}h ${m}m`;
}

function MissionCard({ mission }: { mission: Mission }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const claimMutation = useMutation({
    mutationFn: () => api.claimMission(mission.id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["missions"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast({
        title: "Mission claimed!",
        description: `+${data.xpAwarded} XP · +${data.coinsAwarded} ◈`,
      });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const pct = Math.min(100, Math.round((mission.progress / mission.targetCount) * 100));

  return (
    <div
      className={[
        "panel border rounded-xl p-5 space-y-4 transition",
        mission.claimed
          ? "border-white/5 opacity-50"
          : mission.completed
            ? "border-[#ff2fa6]/30 bg-[#ff2fa6]/5"
            : "border-white/8",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {mission.claimed ? (
              <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
            ) : (
              <Target className="w-4 h-4 text-[#ff2fa6] shrink-0" />
            )}
            <h3 className="font-bold text-white text-[14px]">{mission.title}</h3>
          </div>
          <p className="text-[12px] text-white/40 mt-0.5 pl-6">{mission.description}</p>
        </div>

        <div className="text-right shrink-0">
          <div className="flex items-center gap-1 justify-end">
            <Zap className="w-3 h-3 text-[#e7c64a]" />
            <span className="text-[13px] font-bold text-[#e7c64a]">+{mission.xpReward}</span>
          </div>
          <p className="text-[9px] text-white/25 tracking-widest uppercase">XP</p>
          <div className="flex items-center gap-1 justify-end mt-1">
            <span className="text-[#e7c64a]">◈</span>
            <span className="text-[12px] font-bold text-white/80">+{mission.type === "weekly" ? 50 : 15}</span>
          </div>
          <p className="text-[9px] text-white/25 tracking-widest uppercase">VC</p>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-[10px] text-white/30 mb-1.5">
          <span>{mission.progress} / {mission.targetCount}</span>
          <span>{pct}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/6 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${pct}%`,
              background: mission.completed
                ? "linear-gradient(90deg,#ff2fa6,#ff7a3d)"
                : "rgba(255,255,255,0.2)",
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] text-white/25">
          <Clock className="w-3 h-3" />
          <span>Resets in {countdown(mission.resetAt)}</span>
        </div>

        {mission.completed && !mission.claimed && (
          <button
            type="button"
            onClick={() => claimMutation.mutate()}
            disabled={claimMutation.isPending}
            className="px-4 py-1.5 rounded-lg text-[11px] font-bold tracking-widest uppercase bg-vice-gradient text-white disabled:opacity-40 transition"
          >
            {claimMutation.isPending ? "..." : "Claim"}
          </button>
        )}

        {mission.claimed && (
          <span className="text-[11px] text-green-400 font-semibold tracking-widest uppercase">
            Claimed ✓
          </span>
        )}
      </div>
    </div>
  );
}

export default function MissionsPage() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["missions"],
    queryFn: api.getMissions,
    refetchInterval: 60000,
    staleTime: 30000,
    enabled: !!user,
  });

  const daily = data?.daily ?? [];
  const weekly = data?.weekly ?? [];

  const dailyDone = daily.filter((m) => m.claimed).length;
  const weeklyDone = weekly.filter((m) => m.claimed).length;

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-widest uppercase text-vice-gradient">
            Missions
          </h1>
          <p className="text-[12px] text-white/35 mt-1 tracking-wide">
            Complete missions to earn XP — resets daily and weekly
          </p>
        </div>

        {isLoading && (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 rounded-full border-2 border-[#ff2fa6] border-t-transparent animate-spin" />
          </div>
        )}

        {!isLoading && (
          <>
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] tracking-[0.15em] uppercase text-white/40 font-bold">
                  Daily Missions
                </h2>
                <span className="text-[11px] text-white/30">
                  {dailyDone}/{daily.length} complete
                </span>
              </div>
              {daily.map((m) => (
                <MissionCard key={m.id} mission={m} />
              ))}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] tracking-[0.15em] uppercase text-white/40 font-bold">
                  Weekly Missions
                </h2>
                <span className="text-[11px] text-white/30">
                  {weeklyDone}/{weekly.length} complete
                </span>
              </div>
              {weekly.map((m) => (
                <MissionCard key={m.id} mission={m} />
              ))}
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
