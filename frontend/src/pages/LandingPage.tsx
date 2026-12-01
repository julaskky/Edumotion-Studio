
import { motion } from "framer-motion";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Check,
  Clapperboard,
  Film,
  Layers3,
  Menu,
  Play,
  Sparkles,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const features = [
  {
    icon: BookOpen,
    title: "Intelligent research",
    description:
      "Explore a topic, organize relevant information, and build a strong educational foundation.",
  },
  {
    icon: WandSparkles,
    title: "AI scriptwriting",
    description:
      "Turn complex ideas into engaging, well-structured educational narratives.",
  },
  {
    icon: Layers3,
    title: "Visual storytelling",
    description:
      "Transform scripts into scene-by-scene storyboards and compelling visual sequences.",
  },
  {
    icon: AudioLines,
    title: "Natural narration",
    description:
      "Give your videos a voice with narration, subtitles, and multilingual possibilities.",
  },
  {
    icon: Clapperboard,
    title: "Animation and editing",
    description:
      "Combine scientific animation, visual assets, and cinematic composition.",
  },
  {
    icon: Film,
    title: "Production-ready exports",
    description:
      "Create polished educational videos ready to share, teach, and publish.",
  },
];

const categories = [
  "Science",
  "Technology",
  "History",
  "Mathematics",
  "Medicine",
  "Geography",
  "Nature",
  "Engineering",
  "Arts",
  "Philosophy",
  "Economics",
  "Computing",
];

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-hidden">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
        <Link to="/" className="flex items-center gap-3">
          <div className="gradient-button flex h-10 w-10 items-center justify-center rounded-xl">
            <Clapperboard size={21} />
          </div>
          <div>
            <div className="font-display text-lg font-bold tracking-tight">
              EduMotion <span className="text-violet-300">Studio</span>
            </div>
            <div className="text-[10px] tracking-[.22em] text-slate-500">
              IDEAS INTO MOTION
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
          <a href="#features" className="transition hover:text-white">Features</a>
          <a href="#workflow" className="transition hover:text-white">How it works</a>
          <a href="#possibilities" className="transition hover:text-white">Possibilities</a>
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          <Link to="/login" className="text-sm text-slate-300 transition hover:text-white">
            Sign in
          </Link>
          <Link
            to="/register"
            className="gradient-button rounded-xl px-5 py-3 text-sm font-semibold text-white"
          >
            Get started <ArrowRight className="ml-2 inline" size={15} />
          </Link>
        </div>

        <button
          className="rounded-lg border border-white/10 p-2 text-slate-300 md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      {menuOpen && (
        <div className="glass relative z-30 mx-5 rounded-2xl p-5 md:hidden">
          <div className="flex flex-col gap-5 text-sm text-slate-300">
            <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
            <a href="#workflow" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#possibilities" onClick={() => setMenuOpen(false)}>Possibilities</a>
            <Link to="/login">Sign in</Link>
            <Link to="/register" className="gradient-button rounded-xl p-3 text-center">
              Get started
            </Link>
          </div>
        </div>
      )}

      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pb-28 pt-20 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-36 lg:pt-28">
          <div className="grid-pattern absolute inset-x-0 top-0 -z-10 h-full" />
          <div className="orb absolute -left-36 top-20 -z-10 h-80 w-80 rounded-full bg-violet-600/20" />
          <div className="orb absolute right-0 top-32 -z-10 h-72 w-72 rounded-full bg-cyan-500/10" />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[.07] px-4 py-2 text-xs font-medium text-violet-200">
              <Sparkles size={14} />
              A new way to create educational videos
            </div>

            <h1 className="font-display max-w-3xl text-5xl font-semibold leading-[1.1] tracking-tight sm:text-6xl lg:text-[68px]">
              Turn what you
              <br />
              <span className="gradient-text">know into motion.</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              From a single idea to a complete educational video. Research,
              storytelling, animation, narration and production — brought
              together in one intelligent creative studio.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="gradient-button rounded-xl px-6 py-4 text-sm font-semibold text-white"
              >
                Create your first video <ArrowRight className="ml-2 inline" size={17} />
              </Link>
              <a
                href="#workflow"
                className="flex items-center gap-3 rounded-xl border border-white/10 px-6 py-4 text-sm font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/[.04]"
              >
                <Play size={15} className="fill-current" />
                Explore the workflow
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-xs text-slate-500">
              <span className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Research-led storytelling</span>
              <span className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Scene-by-scene control</span>
              <span className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Full video production</span>
            </div>
          </motion.div>

          <motion.div
            className="relative mx-auto w-full max-w-xl"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
          >
            <div className="orb absolute -right-12 top-10 h-52 w-52 rounded-full bg-violet-500/30" />
            <div className="glass float-animation relative overflow-hidden rounded-3xl p-3 shadow-2xl shadow-violet-950/30">
              <div className="flex items-center justify-between border-b border-white/[.07] px-3 pb-4 pt-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-xs text-slate-300">Production workspace</span>
                </div>
                <span className="text-[10px] text-slate-500">PROJECT / 001</span>
              </div>

              <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#121525] p-6 sm:p-8">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(124,92,231,.24),transparent_65%)]" />
                <div className="relative">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-[10px] text-violet-200">
                      SCIENCE DOCUMENTARY
                    </span>
                    <Sparkles size={17} className="text-violet-300" />
                  </div>
                  <div className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
                    The hidden
                    <br />
                    <span className="text-violet-300">language of</span>
                    <br />
                    the universe
                  </div>
                  <p className="mt-3 text-xs text-slate-400">A journey through mathematics and nature</p>

                  <div className="my-8 flex h-36 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-indigo-950 via-[#242044] to-cyan-950">
                    <div className="relative flex items-center justify-center">
                      <div className="absolute h-28 w-28 rounded-full border border-violet-300/40" />
                      <div className="absolute h-20 w-36 rotate-45 rounded-[50%] border border-cyan-200/50" />
                      <div className="absolute h-20 w-36 -rotate-45 rounded-[50%] border border-violet-200/50" />
                      <div className="h-12 w-12 rounded-full bg-gradient-to-br from-violet-300 to-cyan-300 shadow-[0_0_45px_rgba(167,139,250,.7)]" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Scene 04 of 18</span>
                    <span>Visual generation</span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[38%] rounded-full bg-gradient-to-r from-violet-400 to-cyan-300" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2 pt-4">
                {[
                  { label: "Research", value: "Complete", color: "text-emerald-300" },
                  { label: "Storyboard", value: "18 scenes", color: "text-violet-300" },
                  { label: "Narration", value: "Ready", color: "text-cyan-300" },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-white/[.035] p-3">
                    <div className="text-[10px] text-slate-500">{item.label}</div>
                    <div className={`mt-1 text-xs font-semibold ${item.color}`}>{item.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass absolute -bottom-7 -left-7 hidden rounded-2xl px-4 py-3 shadow-xl sm:block">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-400/10 p-2 text-emerald-300"><Zap size={17} /></div>
                <div>
                  <div className="text-xs font-semibold">Creative pipeline</div>
                  <div className="text-[10px] text-slate-500">One connected workflow</div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section id="workflow" className="border-y border-white/[.06] bg-white/[.015]">
          <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-3 lg:px-10">
            {[
              { number: "01", title: "Start with an idea", text: "Describe the subject you want to teach, explain or explore." },
              { number: "02", title: "Shape the story", text: "Review the research, script and storyboard before production." },
              { number: "03", title: "Bring it to life", text: "Generate visuals, narration and an export-ready educational video." },
            ].map((item) => (
              <div key={item.number} className="flex gap-5">
                <span className="font-display text-3xl font-semibold text-violet-300/60">{item.number}</span>
                <div>
                  <h3 className="font-display text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-xs font-semibold uppercase tracking-[.22em] text-violet-300">One connected studio</div>
            <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything your ideas need to become <span className="gradient-text">experiences.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-slate-400">
              An end-to-end creative environment for educational content, from the first question to the final frame.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06 }}
                  className="rounded-2xl border border-white/[.07] bg-white/[.025] p-6 transition hover:-translate-y-1 hover:border-violet-400/30 hover:bg-violet-400/[.035]"
                >
                  <div className="mb-5 inline-flex rounded-xl border border-violet-300/15 bg-violet-300/[.08] p-3 text-violet-200">
                    <Icon size={21} />
                  </div>
                  <h3 className="font-display text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">{feature.description}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        <section id="possibilities" className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
          <div className="glass relative overflow-hidden rounded-3xl p-8 sm:p-12">
            <div className="orb absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-600/20" />
            <div className="relative grid gap-10 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-300">Explore without limits</div>
                <h2 className="font-display mt-4 max-w-2xl text-3xl font-semibold sm:text-4xl">
                  One studio. A world of subjects.
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">
                  Create educational content across disciplines, audiences and storytelling styles.
                </p>
                <div className="mt-7 flex max-w-2xl flex-wrap gap-2">
                  {categories.map((category) => (
                    <span key={category} className="rounded-full border border-white/10 bg-white/[.035] px-3 py-2 text-xs text-slate-300">
                      {category}
                    </span>
                  ))}
                </div>
              </div>
              <div className="relative flex h-36 w-36 items-center justify-center justify-self-center rounded-full border border-violet-300/20 bg-violet-300/[.04] md:h-44 md:w-44">
                <div className="absolute inset-3 rounded-full border border-cyan-200/20" />
                <div className="absolute inset-7 rounded-full border border-violet-200/20" />
                <Sparkles size={42} className="text-violet-200" />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 pb-28 text-center">
          <div className="orb mx-auto -mb-20 h-40 w-64 rounded-full bg-violet-600/20" />
          <h2 className="font-display relative text-3xl font-semibold sm:text-5xl">
            Your next great lesson starts with an idea.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-400">
            Bring that idea into EduMotion Studio and start shaping it into something people can see, hear and understand.
          </p>
          <Link to="/register" className="gradient-button relative mt-8 inline-flex items-center rounded-xl px-7 py-4 text-sm font-semibold">
            Start creating <ArrowRight className="ml-2" size={17} />
          </Link>
        </section>
      </main>

      <footer className="border-t border-white/[.07] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs text-slate-500 sm:flex-row lg:px-4">
          <div className="font-display text-sm font-semibold text-slate-300">EduMotion Studio</div>
          <div>Research. Storytelling. Animation. Learning.</div>
          <div>© {new Date().getFullYear()} EduMotion Studio</div>
        </div>
      </footer>
    </div>
  );
}
