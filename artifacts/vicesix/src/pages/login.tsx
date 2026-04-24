import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const { mutate, isPending, error } = useMutation({
    mutationFn: api.login,
    onSuccess: ({ user }) => {
      queryClient.setQueryData(["me"], user);
      navigate("/");
    },
  });

  const errMsg =
    error && "data" in error
      ? (error as { data: { error?: string } }).data?.error
      : error?.message;

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-4">
      <div
        className="w-full max-w-[400px] rounded-2xl border border-white/8 p-8"
        style={{
          background: "linear-gradient(180deg,rgba(15,15,22,.9),rgba(8,8,14,.95))",
          backdropFilter: "blur(14px)",
        }}
      >
        <div className="mb-8 text-center">
          <span className="font-extrabold tracking-tight text-2xl text-white">
            VICE
            <span
              style={{
                background: "linear-gradient(90deg,#ff2fa6,#ff6a3d)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              SIX
            </span>
          </span>
          <p className="mt-2 text-[13px] text-white/50">Sign in to your account</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutate({ username: username.trim(), password });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/55 font-semibold mb-2">
              USERNAME
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/30 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/30 transition"
              placeholder="your_handle"
            />
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/55 font-semibold mb-2">
              PASSWORD
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/30 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/30 transition"
              placeholder="••••••••"
            />
          </div>

          {errMsg && (
            <p className="text-[12px] text-red-400 bg-red-500/10 rounded px-3 py-2">
              {errMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3 rounded-md text-white text-[13px] tracking-[0.18em] font-bold uppercase disabled:opacity-50 transition"
            style={{
              background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
              boxShadow: "0 8px 30px rgba(255,47,166,0.35)",
            }}
          >
            {isPending ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-[12px] text-white/40">
          No account?{" "}
          <button
            type="button"
            onClick={() => navigate("/signup")}
            className="text-[#ff2fa6] hover:underline"
          >
            Create one
          </button>
        </p>
      </div>
    </div>
  );
}
