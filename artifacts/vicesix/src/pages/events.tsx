import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Calendar, Zap, Coins, CheckCircle, Loader2, Clock, ChevronRight } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { api, type ViceEvent } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";

const EVENT_COLORS: Record<string, string> = {
  countdown: "#ff2fa6",
  trailer: "#00e5ff",
  digest: "#e7c64a",
};

const EVENT_LABELS: Record<string, string> = {
  countdown: "COUNTDOWN",
  trailer: "TRAILER DROP",
  digest: "DEV DIGEST",
};

function useCountdown(target: Date) {
  const [diff, setDiff] = useState(() => Math.max(0, target.getTime() - Date.now()));
  useEffect(() => {
    const id = setInterval(() => setDiff(Math.max(0, target.getTime() - Date.now())), 1000);
    return () => clearInterval(id);
  }, [target]);

  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return { d, h, m, s };
}

function CountdownTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center">
      <div className="text-[28px] font-extrabold text-white tabular-nums leading-none">
        {String(value).padStart(2, "0")}
      </div>
      <div className="text-[9px] text-white/40 tracking-[0.14em] mt-1 uppercase">{label}</div>
    </div>
  );
}

function EventCard({ event }: { event: ViceEvent }) {
  const queryClient = useQueryClient();
  const accentColor = EVENT_COLORS[event.type] ?? "#ff2fa6";
  const endsAt = new Date(event.endsAt);
  const countdown = useCountdown(event.isUpcoming ? new Date(event.startsAt) : endsAt);

  const participate = useMutation({
    mutationFn: () => api.participateEvent(event.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
  });

  return (
    <div
      className="rounded-xl border border-white/8 bg-[#0f0f16] p-5 flex flex-col gap-4 transition-all hover:border-white/15"
      style={event.isActive ? { borderColor: `${accentColor}40` } : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className="text-[9px] tracking-[0.14em] font-bold px-1.5 py-0.5 rounded"
              style={{ background: `${accentColor}22`, color: accentColor }}
            >
              {EVENT_LABELS[event.type]}
            </span>
            {event.isActive && (
              <span className="flex items-center gap-1 text-[9px] font-bold tracking-wider text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </span>
            )}
            {event.isUpcoming && (
              <span className="text-[9px] font-bold tracking-wider text-white/30">
                UPCOMING
              </span>
            )}
          </div>
          <h3 className="text-[16px] font-extrabold text-white tracking-tight">{event.title}</h3>
          <p className="text-[12px] text-white/45 mt-1.5 leading-relaxed">{event.description}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        {event.coinReward > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-[#e7c64a]">◈</span>
            <span className="text-[13px] font-bold text-white">{event.coinReward.toLocaleString()}</span>
            <span className="text-[11px] text-white/35">coins reward</span>
          </div>
        )}
        {event.xpMultiplier > 1 && (
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#e7c64a]" />
            <span className="text-[13px] font-bold text-white">{event.xpMultiplier}×</span>
            <span className="text-[11px] text-white/35">XP multiplier</span>
          </div>
        )}
      </div>

      {event.isActive && (
        <div
          className="rounded-xl p-4"
          style={{ background: `${accentColor}0a`, border: `1px solid ${accentColor}22` }}
        >
          <p className="text-[10px] text-white/40 tracking-[0.12em] uppercase mb-3">
            {event.type === "countdown" ? "Time Until GTA VI" : "Event Ends In"}
          </p>
          <div className="flex items-center gap-4">
            <CountdownTile label="Days" value={countdown.d} />
            <div className="text-white/30 text-[20px] font-bold pb-3">:</div>
            <CountdownTile label="Hours" value={countdown.h} />
            <div className="text-white/30 text-[20px] font-bold pb-3">:</div>
            <CountdownTile label="Mins" value={countdown.m} />
            <div className="text-white/30 text-[20px] font-bold pb-3">:</div>
            <CountdownTile label="Secs" value={countdown.s} />
          </div>
        </div>
      )}

      {event.isUpcoming && (
        <div className="flex items-center gap-2 text-[12px] text-white/40">
          <Clock className="w-3.5 h-3.5" />
          Starts in {countdown.d}d {countdown.h}h — {new Date(event.startsAt).toLocaleDateString()}
        </div>
      )}

      {event.isActive && (
        <button
          type="button"
          disabled={event.participated || participate.isPending}
          onClick={() => participate.mutate()}
          className="w-full py-2.5 rounded-lg text-[12px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          style={
            event.participated
              ? { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)" }
              : { background: `linear-gradient(90deg,${accentColor},#ff7a3d)`, color: "white" }
          }
        >
          {participate.isPending ? (
            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Joining…</>
          ) : event.participated ? (
            <><CheckCircle className="w-3.5 h-3.5" /> Participating</>
          ) : (
            <>Join Event <ChevronRight className="w-3.5 h-3.5" /></>
          )}
        </button>
      )}
    </div>
  );
}

export default function EventsPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["events"],
    queryFn: api.getEvents,
    staleTime: 30000,
    enabled: !!user,
  });

  const events = data?.events ?? [];
  const active = events.filter((e) => e.isActive);
  const upcoming = events.filter((e) => e.isUpcoming);

  return (
    <DashboardLayout>
      <div className="max-w-[720px] mx-auto px-6 py-6">
        <div className="mb-6">
          <h1 className="text-[22px] font-extrabold tracking-tight text-white">
            VICE <span className="text-vice-gradient">EVENTS</span>
          </h1>
          <p className="text-[13px] text-white/40 mt-1">
            Live events with exclusive rewards. Post during active events to earn coins and bonus XP.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-white/30" />
          </div>
        ) : (
          <div className="space-y-6">
            {active.length > 0 && (
              <section>
                <h2 className="text-[11px] tracking-[0.14em] text-white/40 uppercase font-bold mb-3">
                  Active Events
                </h2>
                <div className="space-y-4">
                  {active.map((ev) => (
                    <EventCard key={ev.id} event={ev} />
                  ))}
                </div>
              </section>
            )}

            {upcoming.length > 0 && (
              <section>
                <h2 className="text-[11px] tracking-[0.14em] text-white/40 uppercase font-bold mb-3">
                  Upcoming Events
                </h2>
                <div className="space-y-4">
                  {upcoming.map((ev) => (
                    <EventCard key={ev.id} event={ev} />
                  ))}
                </div>
              </section>
            )}

            {active.length === 0 && upcoming.length === 0 && (
              <div className="text-center py-16 text-white/30">
                <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-[14px]">No events right now. Check back soon.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
