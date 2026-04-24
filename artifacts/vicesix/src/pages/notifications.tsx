import { useLocation, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Check } from "lucide-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

function notifLabel(type: string): string {
  switch (type) {
    case "reply": return "replied to your post";
    case "mention": return "mentioned you";
    case "upvote": return "upvoted your post";
    case "follow": return "started following you";
    case "thread_locked": return "locked your thread";
    case "reaction": return "reacted to your post";
    case "announcement": return "announcement";
    default: return type;
  }
}

function targetHref(n: { targetType: string | null; targetId: string | null; actorId: string | null }): string | null {
  if (n.targetType === "thread" && n.targetId) return `/thread/${n.targetId}`;
  if (n.targetType === "comment" && n.targetId) return `/thread/${n.targetId}`; // falls to thread page
  if (n.targetType === "user" && n.targetId) return `/profile/${n.targetId}`;
  if (n.actorId) return `/profile/${n.actorId}`;
  return null;
}

export default function NotificationsPage() {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.getNotifications({ limit: 100 }),
  });

  const { mutate: readAll } = useMutation({
    mutationFn: api.markAllNotificationsRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const { mutate: readOne } = useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const items = data?.notifications ?? [];

  return (
    <DashboardLayout>
      <div className="max-w-[720px] mx-auto px-6 py-6">
        <header className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-[#ff3b8a]" />
            <h1 className="text-[20px] font-bold text-white">Notifications</h1>
            {data && data.unread > 0 && (
              <span className="text-[11px] font-bold text-white bg-[#ff3b8a] rounded-full px-2 py-0.5">
                {data.unread} new
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => readAll()}
            className="flex items-center gap-1 text-[12px] text-white/60 hover:text-white"
          >
            <Check className="w-3.5 h-3.5" /> Mark all read
          </button>
        </header>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-white/40 text-[13px] py-10 text-center">You're all caught up.</p>
        ) : (
          <ul className="space-y-1.5">
            {items.map((n) => {
              const href = targetHref(n);
              const unread = !n.readAt;
              return (
                <li
                  key={n.id}
                  onClick={() => {
                    if (unread) readOne(n.id);
                    if (href) navigate(href);
                  }}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${
                    unread
                      ? "border-[#ff3b8a]/30 bg-[#ff3b8a]/6"
                      : "border-white/8 bg-white/2 hover:bg-white/4"
                  }`}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                    style={{ background: "#ff3b8a" }}
                  >
                    {(n.actorUsername ?? "?").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] text-white/90">
                      {n.actorUsername ? (
                        <Link href={`/profile/${n.actorId}`} className="font-semibold hover:underline">
                          @{n.actorUsername}
                        </Link>
                      ) : (
                        <span className="font-semibold">System</span>
                      )}{" "}
                      <span className="text-white/60">{notifLabel(n.type)}</span>
                    </p>
                    {n.body && (
                      <p className="text-[12px] text-white/50 line-clamp-2 mt-0.5">{n.body}</p>
                    )}
                    <p className="text-[11px] text-white/35 mt-1">{timeAgo(n.createdAt)}</p>
                  </div>
                  {unread && <span className="w-2 h-2 rounded-full bg-[#ff3b8a] mt-2" />}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DashboardLayout>
  );
}
