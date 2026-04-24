import { useEffect, useRef, useState } from "react";
import { useLocation, Link } from "wouter";
import { Bell, Search, Bookmark, ChevronDown, LogOut, User as UserIcon, Shield } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { timeAgo } from "@/lib/utils";

function notifLabel(type: string): string {
  switch (type) {
    case "reply": return "replied";
    case "mention": return "mentioned you";
    case "upvote": return "upvoted";
    case "follow": return "followed you";
    case "thread_locked": return "locked your thread";
    case "reaction": return "reacted";
    default: return type;
  }
}

export default function TopBar() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [q, setQ] = useState("");
  const [showNotifs, setShowNotifs] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotifs(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = user?.unreadNotifications ?? 0;

  const { data: notifData } = useQuery({
    queryKey: ["notifications", "popover"],
    queryFn: () => api.getNotifications({ limit: 10 }),
    enabled: showNotifs && !!user,
    staleTime: 10000,
  });

  const { mutate: readAll } = useMutation({
    mutationFn: api.markAllNotificationsRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const items = notifData?.notifications ?? [];

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <header className="h-14 shrink-0 border-b border-white/8 bg-[#0e1117] flex items-center px-4 gap-3 sticky top-0 z-30">
      <Link href="/dashboard" className="flex items-center gap-2 mr-2">
        <span className="font-extrabold tracking-tight text-[16px] text-white">
          VICE<span style={{ color: "#ff3b8a" }}>SIX</span>
        </span>
      </Link>

      <form onSubmit={submitSearch} className="flex-1 max-w-[460px] hidden sm:block">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-white/10 bg-white/3 focus-within:border-[#ff3b8a]/40">
          <Search className="w-3.5 h-3.5 text-white/40" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search threads & users…"
            className="flex-1 bg-transparent text-[13px] text-white placeholder-white/30 outline-none"
          />
        </div>
      </form>

      <div className="flex-1 sm:hidden" />

      {user && (
        <>
          <Link
            href="/bookmarks"
            className="p-2 rounded-md text-white/55 hover:text-white hover:bg-white/5"
            title="Bookmarks"
          >
            <Bookmark className="w-4 h-4" />
          </Link>

          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setShowNotifs((v) => !v)}
              className="relative p-2 rounded-md text-white/55 hover:text-white hover:bg-white/5"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#ff3b8a] text-[9px] font-bold text-white flex items-center justify-center">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </button>
            {showNotifs && (
              <div className="absolute right-0 top-full mt-1 w-[340px] max-h-[440px] overflow-y-auto rounded-lg border border-white/10 bg-[#12151d] shadow-2xl z-40">
                <div className="px-3 py-2 flex items-center justify-between border-b border-white/8">
                  <span className="text-[12px] font-semibold text-white">Notifications</span>
                  <button
                    type="button"
                    onClick={() => readAll()}
                    className="text-[11px] text-white/45 hover:text-white"
                  >
                    Mark all read
                  </button>
                </div>
                {items.length === 0 ? (
                  <p className="text-[12px] text-white/40 p-4 text-center">No notifications yet.</p>
                ) : (
                  <ul>
                    {items.map((n) => {
                      const href =
                        n.targetType === "thread" || n.targetType === "comment"
                          ? `/thread/${n.targetId}`
                          : n.targetType === "user" && n.targetId
                            ? `/profile/${n.targetId}`
                            : null;
                      return (
                        <li
                          key={n.id}
                          className={`px-3 py-2 flex gap-2 items-start border-b border-white/5 cursor-pointer ${
                            !n.readAt ? "bg-[#ff3b8a]/5" : "hover:bg-white/3"
                          }`}
                          onClick={() => {
                            setShowNotifs(false);
                            if (href) navigate(href);
                          }}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-[12px] text-white/85">
                              <span className="font-semibold">@{n.actorUsername ?? "system"}</span>{" "}
                              <span className="text-white/55">{notifLabel(n.type)}</span>
                            </p>
                            {n.body && <p className="text-[11px] text-white/45 truncate">{n.body}</p>}
                            <p className="text-[10px] text-white/35 mt-0.5">{timeAgo(n.createdAt)}</p>
                          </div>
                          {!n.readAt && <span className="w-1.5 h-1.5 rounded-full bg-[#ff3b8a] mt-1.5" />}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Link
                  href="/notifications"
                  className="block text-center text-[12px] text-white/60 hover:text-white py-2 border-t border-white/8"
                >
                  View all
                </Link>
              </div>
            )}
          </div>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setShowMenu((v) => !v)}
              className="flex items-center gap-1.5 p-1 rounded-md text-white/70 hover:text-white hover:bg-white/5"
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                style={{ background: user.neonColor ?? "#ff3b8a" }}
              >
                {user.username.slice(0, 2).toUpperCase()}
              </div>
              <ChevronDown className="w-3 h-3" />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-[180px] rounded-lg border border-white/10 bg-[#12151d] shadow-xl py-1 z-40">
                <Link href={`/profile/${user.id}`} className="flex items-center gap-2 px-3 py-2 text-[12px] text-white/80 hover:bg-white/5">
                  <UserIcon className="w-3.5 h-3.5" /> Profile
                </Link>
                <Link href="/avatar" className="flex items-center gap-2 px-3 py-2 text-[12px] text-white/80 hover:bg-white/5">
                  Customize Avatar
                </Link>
                {(user.role === "moderator" || user.role === "admin") && (
                  <Link href="/mod" className="flex items-center gap-2 px-3 py-2 text-[12px] text-[#f2b23a] hover:bg-white/5">
                    <Shield className="w-3.5 h-3.5" /> Mod Panel
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => logout()}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-[12px] text-white/70 hover:bg-white/5"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign out
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </header>
  );
}
