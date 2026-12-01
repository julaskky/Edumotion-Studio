import { useState } from "react";
import type { FormEvent } from "react";


import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, Clapperboard, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { toast } from "sonner";
import { authService } from "../services/authService";
import { useAuthStore } from "../stores/authStore";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { user, setAuth } = useAuthStore();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (password.length < 8) {
      toast.error("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const result = await authService.register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });

      setAuth(result.access_token, result.user);
      toast.success("Your EduMotion account is ready.");
      navigate("/dashboard", { replace: true });
    } catch (error: any) {
      toast.error(
        error.response?.data?.detail || "Unable to create your account.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-white/[.06] bg-[#0d1019] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="grid-pattern absolute inset-0" />
        <div className="orb absolute -right-20 top-1/3 h-80 w-80 rounded-full bg-cyan-500/15" />
        <Link to="/" className="relative flex items-center gap-3">
          <div className="gradient-button flex h-10 w-10 items-center justify-center rounded-xl"><Clapperboard size={21} /></div>
          <span className="font-display text-lg font-bold">EduMotion <span className="text-violet-300">Studio</span></span>
        </Link>
        <div className="relative max-w-lg">
          <div className="text-xs font-semibold uppercase tracking-[.25em] text-cyan-300">Create something meaningful</div>
          <h1 className="font-display mt-6 text-5xl font-semibold leading-tight">
            Teach ideas. Tell stories. <span className="gradient-text">Move minds.</span>
          </h1>
          <p className="mt-6 max-w-md leading-8 text-slate-400">
            Bring your knowledge to life with an integrated environment for educational video creation.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-3">
            {["AI-assisted research", "Script and storyboard", "Animation and visuals", "Narration and export"].map((item) => (
              <div key={item} className="rounded-xl border border-white/[.07] bg-white/[.025] p-3 text-xs text-slate-300">✦ {item}</div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-slate-600">Your ideas, brought to life.</div>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-white">
            <ArrowLeft size={16} /> Back to home
          </Link>
          <div className="mb-7 lg:hidden">
            <div className="flex items-center gap-3 font-display text-lg font-bold">
              <div className="gradient-button flex h-10 w-10 items-center justify-center rounded-xl"><Clapperboard size={21} /></div>
              EduMotion <span className="text-violet-300">Studio</span>
            </div>
          </div>
          <div className="mb-7">
            <div className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Start creating</div>
            <h2 className="font-display mt-3 text-3xl font-semibold">Create your account</h2>
            <p className="mt-3 text-sm text-slate-500">Your creative studio is just a few details away.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Full name</label>
              <div className="relative">
                <UserRound className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
                <input className="input-field pl-11" placeholder="Your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} maxLength={150} autoComplete="name" />
              </div>
            </div>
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
                <input className="input-field pl-11 pr-12" type={showPassword ? "text" : "password"} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={128} autoComplete="new-password" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" aria-label="Toggle password visibility">
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm text-slate-300">Confirm password</label>
              <input className="input-field" type="password" placeholder="Enter your password again" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" />
            </div>
            <button disabled={loading} className="gradient-button mt-2 w-full rounded-xl py-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Creating your account..." : "Create my account"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            Already have an account? <Link to="/login" className="font-semibold text-violet-300 hover:text-violet-200">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
