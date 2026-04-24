import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShoppingBag, Zap, Palette, Shield, Coins, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { api, type StoreItem } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";

type TabId = "all" | "boost" | "cosmetic" | "badge";

const TABS: { id: TabId; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }[] = [
  { id: "all", label: "All Items", icon: ShoppingBag },
  { id: "boost", label: "Boosts", icon: Zap },
  { id: "cosmetic", label: "Cosmetics", icon: Palette },
  { id: "badge", label: "Badges", icon: Shield },
];

const TYPE_COLORS: Record<string, string> = {
  boost: "#e7c64a",
  cosmetic: "#00e5ff",
  badge: "#ff2fa6",
};

const TYPE_LABELS: Record<string, string> = {
  boost: "BOOST",
  cosmetic: "COSMETIC",
  badge: "BADGE",
};

function ItemCard({ item, coinBalance }: { item: StoreItem; coinBalance: number }) {
  const queryClient = useQueryClient();
  const [justBought, setJustBought] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const mutation = useMutation({
    mutationFn: () => api.purchaseItem(item.id),
    onSuccess: () => {
      setJustBought(true);
      setConfirming(false);
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["storeItems"] });
      queryClient.invalidateQueries({ queryKey: ["store-items"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["boosts"] });
      setTimeout(() => setJustBought(false), 3000);
    },
    onError: (err: Error & { data?: { error?: string } }) => {
      setConfirming(false);
      setError(err.data?.error ?? err.message);
      setTimeout(() => setError(null), 4000);
    },
  });

  const canAfford = coinBalance >= item.cost;
  const isOwned = item.owned && item.type !== "boost";
  const accentColor = TYPE_COLORS[item.type] ?? "#ff2fa6";
  const colorSwatch = item.metadata?.neonColor as string | undefined;

  return (
    <div
      className="rounded-xl border border-white/8 bg-[#0f0f16] p-4 flex flex-col gap-3 transition-all hover:border-white/15"
      style={justBought ? { borderColor: accentColor, boxShadow: `0 0 16px ${accentColor}40` } : undefined}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {colorSwatch ? (
            <div
              className="w-8 h-8 rounded-lg shrink-0 border border-white/10"
              style={{ background: colorSwatch }}
            />
          ) : (
            <div
              className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center"
              style={{ background: `${accentColor}18` }}
            >
              {item.type === "boost" && <Zap className="w-4 h-4" style={{ color: accentColor }} />}
              {item.type === "cosmetic" && <Palette className="w-4 h-4" style={{ color: accentColor }} />}
              {item.type === "badge" && <Shield className="w-4 h-4" style={{ color: accentColor }} />}
            </div>
          )}
          <div>
            <p className="text-[13px] font-semibold text-white leading-tight">{item.name}</p>
            <span
              className="text-[9px] tracking-[0.12em] font-bold px-1.5 py-0.5 rounded"
              style={{ background: `${accentColor}22`, color: accentColor }}
            >
              {TYPE_LABELS[item.type]}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[#e7c64a]">◈</span>
          <span className="text-[14px] font-bold text-white">{item.cost.toLocaleString()}</span>
        </div>
      </div>

      <p className="text-[12px] text-white/50 leading-relaxed">{item.description}</p>

      {error && (
        <div className="flex items-center gap-1.5 text-[11px] text-red-400">
          <AlertCircle className="w-3 h-3 shrink-0" />
          {error}
        </div>
      )}

      {confirming ? (
        <div className="mt-auto flex gap-2">
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="flex-1 py-2 rounded-lg text-[12px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 disabled:opacity-60"
            style={{ background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)", color: "white" }}
          >
            {mutation.isPending ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Buying…</>
            ) : (
              <>Confirm ◈ {item.cost.toLocaleString()}</>
            )}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="px-3 py-2 rounded-lg text-[12px] font-semibold transition-all"
            style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={isOwned || !canAfford || mutation.isPending}
          onClick={() => setConfirming(true)}
          className="mt-auto w-full py-2 rounded-lg text-[12px] font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          style={
            isOwned
              ? { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)" }
              : justBought
                ? { background: `${accentColor}22`, color: accentColor }
                : canAfford
                  ? { background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)", color: "white" }
                  : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.3)" }
          }
        >
          {justBought ? (
            <><CheckCircle className="w-3.5 h-3.5" /> Purchased!</>
          ) : isOwned ? (
            <><CheckCircle className="w-3.5 h-3.5" /> Owned</>
          ) : !canAfford ? (
            "Not enough coins"
          ) : (
            <>Buy for ◈ {item.cost.toLocaleString()}</>
          )}
        </button>
      )}
    </div>
  );
}

export default function StorePage() {
  const [tab, setTab] = useState<TabId>("all");
  const { user } = useAuth();

  const { data: meData } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.getMe().then((r) => r.user),
    enabled: !!user,
    staleTime: 0,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["storeItems"],
    queryFn: api.getStoreItems,
    staleTime: 30000,
  });

  const items = data?.items ?? [];
  const filtered = tab === "all" ? items : items.filter((i) => i.type === tab);
  const coinBalance = meData?.coinBalance ?? 0;

  return (
    <DashboardLayout>
      <div className="max-w-[820px] mx-auto px-6 py-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-extrabold tracking-tight text-white">
              VICE <span className="text-vice-gradient">STORE</span>
            </h1>
            <p className="text-[13px] text-white/40 mt-1">
              Spend your Vice Coins on boosts, cosmetics and exclusive badges.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#1a1a24] border border-white/10 rounded-xl px-4 py-2.5">
            <span className="text-[#e7c64a] text-lg">◈</span>
            <div>
              <p className="text-[11px] text-white/40 tracking-wide uppercase">Your Balance</p>
              <p className="text-[18px] font-extrabold text-white leading-tight">
                {coinBalance.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-white/4 border border-white/8 rounded-lg p-1 mb-6 w-fit">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold tracking-wide transition"
              style={
                tab === id
                  ? { background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)", color: "white" }
                  : { color: "rgba(255,255,255,0.5)" }
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-white/30" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-white/30">
            <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-[14px]">No items available</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <ItemCard key={item.id} item={item} coinBalance={coinBalance} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
