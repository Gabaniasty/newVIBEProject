export type PublicUser = {
  id: string;
  username: string;
  gender: "male" | "female";
  neonColor: string;
  xp: number;
  level: number;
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

  saveCharacter: (body: { gender?: string; neonColor?: string }) =>
    apiFetch<{ user: PublicUser }>("/me/character", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};
