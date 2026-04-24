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
    <div className="min-h-screen flex overflow-hidden bg-[#08080d]">
      <div className="hidden lg:block lg:flex-1 relative overflow-hidden">
        <img
          src="/hero.jpg"
          alt="VICE SIX Forums"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg,transparent 55%,rgba(8,8,13,0.95) 88%,rgba(8,8,13,1) 100%), linear-gradient(180deg,transparent 30%,rgba(0,0,0,0.35) 100%)",
          }}
        />
      </div>

      <div className="relative w-full lg:w-[440px] flex-shrink-0 flex flex-col justify-center px-10 py-12">
        <div className="lg:hidden absolute inset-0 -z-10">
          <img
            src="/hero.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-20"
          />
          <div className="absolute inset-0 bg-[#08080d]/80" />
        </div>

        <div className="mb-8">
          <span className="font-extrabold tracking-tight text-[32px] text-white leading-none">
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
          <p className="mt-3 text-[14px] text-white/45 leading-relaxed">
            Join the community. Create your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
              CHARACTER
            </label>
            <div className="flex gap-2">
              {(["male", "female"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className="flex-1 py-2.5 rounded-lg text-[12px] tracking-[0.14em] font-bold uppercase transition border"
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
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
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
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-[14px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/25 transition"
              placeholder="your_handle"
            />
            <p className="mt-1 text-[11px] text-white/25">Letters, numbers and underscores only</p>
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
              PASSWORD
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              minLength={6}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-[14px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/25 transition"
              placeholder="Min 6 characters"
            />
          </div>

          <div>
            <label className="block text-[11px] tracking-[0.18em] text-white/50 font-semibold mb-2">
              CONFIRM PASSWORD
            </label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-[14px] text-white placeholder-white/25 focus:outline-none focus:border-[#ff2fa6]/60 focus:ring-1 focus:ring-[#ff2fa6]/25 transition"
              placeholder="••••••••"
            />
            {confirm && password !== confirm && (
              <p className="mt-1 text-[11px] text-red-400">Passwords don't match</p>
            )}
          </div>

          {errMsg && (
            <p className="text-[12px] text-red-400 bg-red-500/10 rounded-lg px-3 py-2">
              {errMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending || (!!confirm && password !== confirm)}
            className="w-full py-3.5 rounded-lg text-white text-[13px] tracking-[0.18em] font-bold uppercase disabled:opacity-50 transition"
            style={{
              background: "linear-gradient(90deg,#ff2fa6,#ff7a3d)",
              boxShadow: "0 8px 30px rgba(255,47,166,0.35)",
            }}
          >
            {isPending ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-[12px] text-white/35">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-[#ff2fa6] hover:underline font-semibold"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
