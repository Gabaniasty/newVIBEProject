export type PublicUser = {
  id: string;
  username: string;
  gender: "male" | "female";
  neonColor: string;
  xp: number;
  level: number;
  reputation: number;
  influence: number;
  credibility: number;
  threadCount: number;
  commentCount: number;
  upvotesReceived: number;
  dailyStreak: number;
  lastActiveDate: string | null;
  createdAt: string;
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

export type ThreadSummary = {
  id: string;
  title: string;
  category: string;
  body: string;
  score: number;
  commentCount: number;
  createdAt: string;
  authorId: string;
  authorUsername: string | null;
  userVote: 1 | -1 | null;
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
};

export type ThreadDetail = ThreadSummary & {
  comments?: CommentWithReplies[];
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

  saveCharacter: (body: { gender?: string; neonColor?: string }) =>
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

  getThreads: (params?: {
    sort?: string;
    category?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.sort) qs.set("sort", params.sort);
    if (params?.category) qs.set("category", params.category);
    if (params?.page) qs.set("page", String(params.page));
    return apiFetch<{ threads: ThreadSummary[]; page: number; limit: number }>(
      `/threads?${qs}`,
    );
  },

  createThread: (body: { title: string; category: string; body: string }) =>
    apiFetch<{ thread: ThreadSummary }>("/threads", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getThread: (id: string) =>
    apiFetch<{ thread: ThreadSummary; comments: CommentWithReplies[] }>(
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
};
