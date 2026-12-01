import { useState } from "react";
import type { FormEvent } from "react";


import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, Clapperboard, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";
import { authService } from "../services/authService";
import { useAuthStore } from "../stores/authStore";

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, setAuth } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);

    try {
      const result = await authService.login({
        email: email.trim(),
        password,
      });

      setAuth(result.access_token, result.user);
      toast.success(`Welcome back, ${result.user.full_name.split(" ")[0]}.`);
      navigate("/dashboard", { replace: true });
    } catch (error: any) {
      toast.error(
        error.response?.data?.detail || "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-white/[.06] bg-[#0d1019] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="grid-pattern absolute inset-0 opacity-70" />
        <div className="orb absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-violet-600/20" />
        <Link to="/" className="relative flex items-center gap-3">
          <div className="gradient-button flex h-10 w-10 items-center justify-center rounded-xl"><Clapperboard size={21} /></div>
          <span className="font-display text-lg font-bold">EduMotion <span className="text-violet-300">Studio</span></span>
        </Link>
        <div className="relative max-w-lg">
          <div className="mb-6 text-xs font-semibold uppercase tracking-[.25em] text-violet-300">Your creative workspace</div>
          <h1 className="font-display text-5xl font-semibold leading-tight">
            Great ideas deserve to be <span className="gradient-text">seen and heard.</span>
          </h1>
          <p className="mt-6 max-w-md leading-8 text-slate-400">
            Continue creating educational experiences through research, storytelling, animation and intelligent production.
          </p>
          <div className="mt-10 flex items-center gap-3 text-sm text-slate-500">
            <div className="flex -space-x-2">
              <div className="h-8 w-8 rounded-full border-2 border-[#0d1019] bg-violet-500" />
              <div className="h-8 w-8 rounded-full border-2 border-[#0d1019] bg-cyan-500" />
              <div className="h-8 w-8 rounded-full border-2 border-[#0d1019] bg-emerald-500" />
            </div>
            Built for curious minds and creative educators
          </div>
        </div>
        <div className="relative text-xs text-slate-600">Ideas into motion.</div>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-12 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-white">
            <ArrowLeft size={16} /> Back to home
          </Link>
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3 font-display text-lg font-bold">
              <div className="gradient-button flex h-10 w-10 items-center justify-center rounded-xl"><Clapperboard size={21} /></div>
              EduMotion <span className="text-violet-300">Studio</span>
            </div>
          </div>
          <div className="mb-8">
            <div className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Welcome back</div>
            <h2 className="font-display mt-3 text-3xl font-semibold">Sign in to your studio</h2>
            <p className="mt-3 text-sm text-slate-500">Pick up where your creativity left off.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Email address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
                <input className="input-field pl-11" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Password</label>
              <div className="relative">
                <LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
                <input className="input-field pl-11 pr-12" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" aria-label="Toggle password visibility">
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <button disabled={loading} className="gradient-button w-full rounded-xl py-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Signing in..." : "Sign in to EduMotion"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Don't have an account? <Link to="/register" className="font-semibold text-violet-300 hover:text-violet-200">Create one</Link>
          </p>
          <p className="mt-12 text-center text-xs leading-6 text-slate-600">
            By continuing, you agree to use EduMotion Studio responsibly and respect applicable content rights.
          </p>
        </div>
      </div>
    </div>
  );
}
