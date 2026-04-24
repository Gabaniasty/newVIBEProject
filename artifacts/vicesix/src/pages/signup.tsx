import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function SignupPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");

  const { mutate, isPending, error } = useMutation({
    mutationFn: api.signup,
    onSuccess: ({ user }) => {
      queryClient.setQueryData(["me"], user);
      navigate("/");
    },
  });

  const errMsg =
    error && "data" in error
      ? (error as { data: { error?: string } }).data?.error
      : error?.message;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return;
    mutate({ username: username.trim(), password, gender });
  };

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
          <p className="mt-2 text-[13px] text-white/50">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/55 font-semibold mb-2">
              CHARACTER
            </label>
            <div className="flex gap-2">
              {(["male", "female"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className="flex-1 py-2.5 rounded-md text-[12px] tracking-[0.14em] font-bold uppercase transition border"
                  style={
                    gender === g
                      ? {
                          background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
                          borderColor: "transparent",
                          color: "white",
                        }
                      : {
                          background: "rgba(255,255,255,0.04)",
                          borderColor: "rgba(255,255,255,0.1)",
                          color: "rgba(255,255,255,0.5)",
                        }
                  }
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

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
              minLength={3}
              maxLength={32}
              pattern="[a-zA-Z0-9_]+"
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/30 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/30 transition"
              placeholder="your_handle"
            />
            <p className="mt-1 text-[11px] text-white/30">Letters, numbers and underscores only</p>
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/55 font-semibold mb-2">
              PASSWORD
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              minLength={6}
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/30 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/30 transition"
              placeholder="Min 6 characters"
            />
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/55 font-semibold mb-2">
              CONFIRM PASSWORD
            </label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-2.5 text-[14px] text-white placeholder-white/30 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/30 transition"
              placeholder="••••••••"
            />
            {confirm && password !== confirm && (
              <p className="mt-1 text-[11px] text-red-400">Passwords don't match</p>
            )}
          </div>

          {errMsg && (
            <p className="text-[12px] text-red-400 bg-red-500/10 rounded px-3 py-2">
              {errMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending || (!!confirm && password !== confirm)}
            className="w-full py-3 rounded-md text-white text-[13px] tracking-[0.18em] font-bold uppercase disabled:opacity-50 transition"
            style={{
              background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
              boxShadow: "0 8px 30px rgba(255,47,166,0.35)",
            }}
          >
            {isPending ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-[12px] text-white/40">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-[#ff2fa6] hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
