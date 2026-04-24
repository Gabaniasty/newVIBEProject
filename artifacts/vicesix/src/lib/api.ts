export type PublicUser = {
  id: string;
  username: string;
  gender: "male" | "female";
  neonColor: string;
  equippedBadge: string | null;
  role: "user" | "moderator" | "admin";
  bio: string | null;
  avatarUrl: string | null;
  xp: number;
  level: number;
  coinBalance: number;
  reputation: number;
  influence: number;
  credibility: number;
  threadCount: number;
  commentCount: number;
  upvotesReceived: number;
  dailyStreak: number;
  lastActiveDate: string | null;
  weeklyXp: number;
  weeklyXpReset: string | null;
  createdAt: string;
  unreadNotifications?: number;
};

export type StoreItem = {
  id: string;
  type: "boost" | "cosmetic" | "badge";
  name: string;
  description: string;
  cost: number;
  metadata: Record<string, string>;
  active: boolean;
  owned: boolean;
};

export type ViceEvent = {
  id: string;
  title: string;
  type: "countdown" | "trailer" | "digest";
  description: string;
  startsAt: string;
  endsAt: string;
  xpMultiplier: number;
  coinReward: number;
  active: boolean;
  isActive: boolean;
  isUpcoming: boolean;
  participated: boolean;
};

export type ActiveBoost = {
  id: string;
  type: string;
  label: string;
  desc: string;
  multiplier: number;
  expiresAt: string;
  createdAt: string;
};

export type Crew = {
  id: string;
  name: string;
  tag: string;
  description: string | null;
  crewXp: number;
  createdAt: string;
  memberCount: number;
  rank?: number;
};

export type CrewMember = {
  userId: string;
  role: string;
  joinedAt: string;
  username: string;
  gender: string;
  neonColor: string;
  level: number;
  xp: number;
};

export type Mission = {
  id: string;
  type: "daily" | "weekly";
  key: string;
  title: string;
  description: string;
  xpReward: number;
  targetCount: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  resetAt: string;
};

export type LeaderboardUser = {
  id: string;
  username: string;
  gender: string;
  neonColor: string;
  level: number;
  xp: number;
  weeklyXp: number;
  rank: number;
  score: number;
};

export type LeaderboardCrew = {
  id: string;
  name: string;
  tag: string;
  crewXp: number;
  memberCount: number;
  rank: number;
  score: number;
};

export type ReactionType = "fire" | "eyes" | "heart" | "laugh" | "down";
export type ReactionCounts = Record<ReactionType, number>;

export type ThreadSummary = {
  id: string;
  title: string;
  category: string;
  body: string;
  type?: "discussion" | "poll";
  tags?: string[];
  pinned?: boolean;
  locked?: boolean;
  viewCount?: number;
  lastActivityAt?: string;
  score: number;
  commentCount: number;
  createdAt: string;
  authorId: string;
  authorUsername: string | null;
  userVote: 1 | -1 | null;
};

export type CrewThreadSummary = {
  id: string;
  title: string;
  category: string;
  score: number;
  commentCount: number;
  createdAt: string;
  authorUsername: string | null;
};

export type CommentWithReplies = {
  id: string;
  threadId: string;
  parentId: string | null;
  body: string;
  score: number;
  createdAt: string;
  authorId: string;
  authorUsername: string | null;
  userVote: 1 | -1 | null;
  replies: CommentWithReplies[];
  reactions?: ReactionCounts;
  myReactions?: ReactionType[];
};

export type PollOption = { id: string; label: string; order: number; count: number };
export type PollPayload = {
  id: string;
  question: string;
  multiSelect: boolean;
  closesAt: string | null;
  options: PollOption[];
  mine: string[];
  totalVotes: number;
};

export type ThreadDetail = ThreadSummary & {
  comments?: CommentWithReplies[];
  bookmarked?: boolean;
  reactions?: ReactionCounts;
  myReactions?: ReactionType[];
  poll?: PollPayload | null;
};

export type NotificationItem = {
  id: string;
  type: string;
  actorId: string | null;
  actorUsername: string | null;
  targetType: string | null;
  targetId: string | null;
  body: string;
  readAt: string | null;
  createdAt: string;
};

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body?.error ?? `HTTP ${res.status}`), {
      status: res.status,
      data: body,
    });
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  getMe: () => apiFetch<{ user: PublicUser }>("/me"),

  signup: (body: {
    username: string;
    password: string;
    gender?: string;
    neonColor?: string;
  }) =>
    apiFetch<{ user: PublicUser }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { username: string; password: string }) =>
    apiFetch<{ user: PublicUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  logout: () =>
    apiFetch<{ ok: boolean }>("/auth/logout", { method: "POST" }),

  saveCharacter: (body: { gender?: string; neonColor?: string; bio?: string }) =>
    apiFetch<{ user: PublicUser }>("/me/character", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  getBoosts: () =>
    apiFetch<{ boosts: ActiveBoost[] }>("/me/boosts"),

  activateBoost: (type: string) =>
    apiFetch<{ boost: ActiveBoost }>("/me/boosts/activate", {
      method: "POST",
      body: JSON.stringify({ type }),
    }),

  getCrews: () => apiFetch<{ crews: Crew[] }>("/crews"),

  createCrew: (body: { name: string; tag: string; description?: string }) =>
    apiFetch<{ crew: Crew }>("/crews", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getCrew: (id: string) =>
    apiFetch<{ crew: Crew; members: CrewMember[]; threads: CrewThreadSummary[]; isMember: boolean }>(
      `/crews/${id}`,
    ),

  joinCrew: (id: string) =>
    apiFetch<{ success: boolean; memberCount: number }>(`/crews/${id}/join`, {
      method: "POST",
    }),

  leaveCrew: (id: string) =>
    apiFetch<{ success: boolean }>(`/crews/${id}/leave`, { method: "POST" }),

  getMyCrew: () =>
    apiFetch<{ crew: Crew | null; role?: string }>("/me/crew"),

  getMissions: () =>
    apiFetch<{ daily: Mission[]; weekly: Mission[] }>("/me/missions"),

  claimMission: (id: string) =>
    apiFetch<{ success: boolean; xpAwarded: number; coinsAwarded: number }>(`/me/missions/${id}/claim`, {
      method: "POST",
    }),

  getLeaderboard: (params?: { tab?: string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.tab) qs.set("tab", params.tab);
    if (params?.page) qs.set("page", String(params.page));
    return apiFetch<{
      tab: string;
      entries: (LeaderboardUser | LeaderboardCrew)[];
    }>(`/leaderboard?${qs}`);
  },

  getThreads: (params?: {
    sort?: string;
    category?: string;
    tag?: string;
    q?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.sort) qs.set("sort", params.sort);
    if (params?.category) qs.set("category", params.category);
    if (params?.tag) qs.set("tag", params.tag);
    if (params?.q) qs.set("q", params.q);
    if (params?.page) qs.set("page", String(params.page));
    return apiFetch<{ threads: ThreadSummary[]; page: number; limit: number }>(
      `/threads?${qs}`,
    );
  },

  createThread: (body: {
    title: string;
    category: string;
    body: string;
    crewId?: string;
    tags?: string[];
    type?: "discussion" | "poll";
    poll?: { question: string; options: string[]; multiSelect: boolean; closesAt?: string };
  }) =>
    apiFetch<{ thread: ThreadSummary }>("/threads", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getThread: (id: string) =>
    apiFetch<{ thread: ThreadDetail; comments: CommentWithReplies[] }>(
      `/threads/${id}`,
    ),

  createComment: (
    threadId: string,
    body: { body: string; parentId?: string },
  ) =>
    apiFetch<{ comment: CommentWithReplies }>(`/threads/${threadId}/comments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  voteThread: (id: string, value: 1 | -1 | 0) =>
    apiFetch<{ score: number; userVote: 1 | -1 | null }>(
      `/threads/${id}/vote`,
      { method: "POST", body: JSON.stringify({ value }) },
    ),

  voteComment: (id: string, value: 1 | -1 | 0) =>
    apiFetch<{ score: number; userVote: 1 | -1 | null }>(
      `/comments/${id}/vote`,
      { method: "POST", body: JSON.stringify({ value }) },
    ),

  react: (targetType: "thread" | "comment", targetId: string, type: ReactionType) =>
    apiFetch<{ counts: ReactionCounts; mine: ReactionType[]; added: boolean }>(
      `/${targetType}/${targetId}/reactions`,
      { method: "POST", body: JSON.stringify({ type }) },
    ),

  bookmarkThread: (id: string) =>
    apiFetch<{ bookmarked: boolean }>(`/threads/${id}/bookmark`, { method: "POST" }),

  unbookmarkThread: (id: string) =>
    apiFetch<{ bookmarked: boolean }>(`/threads/${id}/bookmark`, { method: "DELETE" }),

  getBookmarks: () =>
    apiFetch<{ threads: ThreadSummary[] }>(`/me/bookmarks`),

  pinThread: (id: string, pinned: boolean) =>
    apiFetch<{ pinned: boolean }>(`/threads/${id}/pin`, {
      method: "POST",
      body: JSON.stringify({ pinned }),
    }),

  lockThread: (id: string, locked: boolean) =>
    apiFetch<{ locked: boolean }>(`/threads/${id}/lock`, {
      method: "POST",
      body: JSON.stringify({ locked }),
    }),

  deleteThread: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/threads/${id}`, { method: "DELETE" }),

  deleteComment: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/comments/${id}`, { method: "DELETE" }),

  followUser: (id: string) =>
    apiFetch<{ following: boolean }>(`/users/${id}/follow`, { method: "POST" }),

  unfollowUser: (id: string) =>
    apiFetch<{ following: boolean }>(`/users/${id}/follow`, { method: "DELETE" }),

  getFollowStatus: (id: string) =>
    apiFetch<{ followers: number; following: number; isFollowing: boolean }>(
      `/users/${id}/follow-status`,
    ),

  getNotifications: (params?: { unread?: boolean; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.unread) qs.set("unread", "1");
    if (params?.limit) qs.set("limit", String(params.limit));
    return apiFetch<{ notifications: NotificationItem[]; unread: number }>(
      `/me/notifications?${qs}`,
    );
  },

  markNotificationRead: (id: string) =>
    apiFetch<{ ok: boolean }>(`/me/notifications/${id}/read`, { method: "POST" }),

  markAllNotificationsRead: () =>
    apiFetch<{ ok: boolean }>(`/me/notifications/read-all`, { method: "POST" }),

  search: (q: string, type: "threads" | "users" | "all" = "all") => {
    const qs = new URLSearchParams({ q, type });
    return apiFetch<{
      threads?: ThreadSummary[];
      users?: { id: string; username: string; neonColor: string; level: number; xp: number; gender: string }[];
    }>(`/search?${qs}`);
  },

  userSearch: (q: string) =>
    apiFetch<{ users: { id: string; username: string; neonColor: string }[] }>(
      `/users/search?q=${encodeURIComponent(q)}`,
    ),

  votePoll: (id: string, optionIds: string[]) =>
    apiFetch<{ options: { id: string; count: number }[]; mine: string[]; totalVotes: number }>(
      `/polls/${id}/vote`,
      { method: "POST", body: JSON.stringify({ optionIds }) },
    ),

  getModLog: () =>
    apiFetch<{
      entries: {
        id: string;
        moderatorId: string;
        moderatorUsername: string | null;
        action: string;
        targetType: string;
        targetId: string;
        reason: string | null;
        createdAt: string;
      }[];
    }>(`/mod/log`),

  setUserRole: (id: string, role: "user" | "moderator" | "admin") =>
    apiFetch<{ user: { id: string; username: string; role: string } }>(
      `/mod/users/${id}/role`,
      { method: "POST", body: JSON.stringify({ role }) },
    ),

  getStoreItems: () =>
    apiFetch<{ items: StoreItem[] }>("/store/items"),

  purchaseItem: (itemId: string) =>
    apiFetch<{ success: boolean; coinBalance: number; neonColor?: string }>(
      `/store/purchase/${itemId}`,
      { method: "POST" },
    ),

  getEvents: () =>
    apiFetch<{ events: ViceEvent[] }>("/events"),

  getEvent: (id: string) =>
    apiFetch<{ event: ViceEvent }>(`/events/${id}`),

  participateEvent: (id: string) =>
    apiFetch<{ success: boolean; participated: boolean }>(
      `/events/${id}/participate`,
      { method: "POST" },
    ),

  getUserProfile: (id: string) =>
    apiFetch<{
      user: {
        id: string;
        username: string;
        gender: string;
        neonColor: string;
        equippedBadge: string | null;
        role: "user" | "moderator" | "admin";
        bio: string | null;
        avatarUrl: string | null;
        xp: number;
        level: number;
        reputation: number;
        influence: number;
        credibility: number;
        threadCount: number;
        commentCount: number;
        upvotesReceived: number;
        dailyStreak: number;
        weeklyXp: number;
        createdAt: string;
      };
      crew: { crewId: string; role: string; name: string; tag: string } | null;
      recentThreads: {
        id: string;
        title: string;
        category: string;
        score: number;
        commentCount: number;
        createdAt: string;
      }[];
      recentComments: {
        id: string;
        threadId: string;
        body: string;
        score: number;
        createdAt: string;
        threadTitle: string;
      }[];
    }>(`/users/${id}`),
};
