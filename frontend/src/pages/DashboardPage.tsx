
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  FolderKanban,
  Layers3,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Video,
  WandSparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  projectService,
  type Project,
} from "../services/projectService";

function formatDate(date: string): string {
  if (!date) return "Recently updated";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Recently updated";
  }

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatStatus(status: string): string {
  return status
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusStyle(status: string): string {
  const normalized = status.toLowerCase();

  if (["completed", "complete", "published"].includes(normalized)) {
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
  }

  if (
    ["active", "processing", "in_progress", "in progress"].includes(
      normalized,
    )
  ) {
    return "border-blue-400/20 bg-blue-400/10 text-blue-300";
  }

  return "border-amber-400/20 bg-amber-400/10 text-amber-300";
}

function getNextAction(project: Project): string {
  if (!project.ai_analysis) return "Analyse topic";
  if (!project.ai_analysis_approved) return "Review topic analysis";
  if (!project.research_plan) return "Create research plan";
  if (!project.research_plan_approved) return "Review research plan";

  return "Continue project";
}

export default function DashboardPage() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await projectService.list();
      setProjects(data);
    } catch (err) {
      console.error("Dashboard project loading failed:", err);
      setError(
        "We could not load your projects. Please check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const statistics = useMemo(() => {
    const drafts = projects.filter(
      (project) => project.status.toLowerCase() === "draft",
    ).length;

    const completed = projects.filter((project) =>
      ["completed", "complete", "published"].includes(
        project.status.toLowerCase(),
      ),
    ).length;

    const active = projects.filter(
      (project) =>
        !["draft", "archived", "completed", "complete", "published"].includes(
          project.status.toLowerCase(),
        ),
    ).length;

    const approvedResearch = projects.filter(
      (project) => project.research_plan_approved === true,
    ).length;

    return {
      total: projects.length,
      drafts,
      active,
      approvedResearch,
      completed,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return projects.slice(0, 6);

    return projects.filter((project) =>
      [
        project.title,
        project.topic,
        project.subject ?? "",
        project.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [projects, search]);

  const statCards = [
    {
      label: "Total projects",
      value: statistics.total,
      description: "Your saved video projects",
      icon: FolderKanban,
      color: "text-blue-300",
      background: "bg-blue-400/10",
    },
    {
      label: "Draft projects",
      value: statistics.drafts,
      description: "Projects being prepared",
      icon: Clock3,
      color: "text-amber-300",
      background: "bg-amber-400/10",
    },
    {
      label: "Active projects",
      value: statistics.active,
      description: "Projects beyond draft status",
      icon: Activity,
      color: "text-purple-300",
      background: "bg-purple-400/10",
    },
    {
      label: "Approved research plans",
      value: statistics.approvedResearch,
      description: "Ready for subsequent production stages",
      icon: CheckCircle2,
      color: "text-emerald-300",
      background: "bg-emerald-400/10",
    },
  ];

  return (
    <div className="min-h-screen bg-[#080b14] text-white">
      <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8 lg:px-10">
        {/* Header */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-purple-300">
              <Sparkles size={16} />
              <span>AI-powered video production</span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Production dashboard
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
              Manage your educational video projects, continue your work and
              move ideas through the production pipeline.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void loadProjects()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => navigate("/projects/new")}
              className="gradient-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
            >
              <Plus size={18} />
              Create project
            </button>
          </div>
        </section>

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/[0.07] bg-[#111827] p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">{stat.label}</p>

                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.background}`}
                  >
                    <Icon size={19} className={stat.color} />
                  </div>
                </div>

                <p className="mt-5 text-3xl font-bold tracking-tight">
                  {loading ? "—" : stat.value}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {stat.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* Main workspace banner */}
        <section className="relative overflow-hidden rounded-3xl border border-purple-400/20 bg-gradient-to-br from-[#241b48] via-[#171b39] to-[#111827] p-7 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-300/20 bg-purple-300/10 px-3 py-1.5 text-xs font-medium text-purple-200">
              <WandSparkles size={14} />
              Your creative production workspace
            </div>

            <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
              From educational idea
              <br />
              to finished video.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              Develop your topic, generate a research plan, prepare your
              script and storyboard, and create an engaging educational video
              through one integrated workspace.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate("/projects/new")}
                className="gradient-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
              >
                <Plus size={17} />
                Start a new project
                <ArrowRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => navigate("/projects")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-6 py-3 text-sm font-semibold transition hover:bg-white/10"
              >
                <FolderKanban size={17} />
                Project library
              </button>
            </div>
          </div>
        </section>

        {/* Project library */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold">Your projects</h2>
              <p className="mt-1 text-sm text-slate-400">
                Continue working on your existing educational video projects.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/projects")}
              className="inline-flex items-center gap-2 self-start text-sm font-medium text-purple-300 transition hover:text-purple-200"
            >
              View all projects
              <ArrowRight size={16} />
            </button>
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects by title, topic or subject..."
              className="w-full rounded-xl border border-white/10 bg-[#111827] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-purple-400/50"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="flex flex-col gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle size={20} className="shrink-0 text-red-300" />
                <p className="text-sm text-red-200">{error}</p>
              </div>

              <button
                type="button"
                onClick={() => void loadProjects()}
                className="text-sm font-semibold text-red-200 hover:text-white"
              >
                Try again
              </button>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-2xl border border-white/[0.07] bg-[#111827]"
                />
              ))}
            </div>
          )}

          {/* Projects */}
          {!loading && !error && filteredProjects.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map((project) => (
                <button
                  type="button"
                  key={project.id}
                  onClick={() => navigate(`/projects/${project.id}`)}
                  className="group flex min-h-64 flex-col rounded-2xl border border-white/[0.07] bg-[#111827] p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-purple-400/30 hover:bg-[#151d2e]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10 text-purple-300">
                      <Video size={21} />
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(project.status)}`}
                    >
                      {formatStatus(project.status)}
                    </span>
                  </div>

                  <h3 className="mt-5 line-clamp-2 text-lg font-semibold text-white group-hover:text-purple-200">
                    {project.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">
                    {project.topic}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {project.subject && (
                      <span className="rounded-lg bg-white/[0.05] px-2.5 py-1 text-xs text-slate-300">
                        {project.subject}
                      </span>
                    )}

                    <span className="rounded-lg bg-white/[0.05] px-2.5 py-1 text-xs text-slate-300">
                      {project.target_duration_minutes} min
                    </span>

                    <span className="rounded-lg bg-white/[0.05] px-2.5 py-1 text-xs text-slate-300">
                      {formatStatus(project.video_style)}
                    </span>
                  </div>

                  <div className="mt-auto border-t border-white/[0.07] pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        Updated {formatDate(project.updated_at)}
                      </span>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 transition group-hover:text-purple-200">
                        Open workspace
                        <ArrowUpRight size={15} />
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span
                        className={`rounded-md px-2 py-1 text-[10px] ${
                          project.ai_analysis_approved
                            ? "bg-emerald-400/10 text-emerald-300"
                            : "bg-white/[0.05] text-slate-400"
                        }`}
                      >
                        {project.ai_analysis_approved
                          ? "Analysis approved"
                          : "Analysis pending"}
                      </span>

                      <span
                        className={`rounded-md px-2 py-1 text-[10px] ${
                          project.research_plan_approved
                            ? "bg-emerald-400/10 text-emerald-300"
                            : "bg-white/[0.05] text-slate-400"
                        }`}
                      >
                        {project.research_plan_approved
                          ? "Research approved"
                          : "Research pending"}
                      </span>
                    </div>

                    <p className="mt-3 text-xs font-medium text-purple-200">
                      Next: {getNextAction(project)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* No search results */}
          {!loading &&
            !error &&
            projects.length > 0 &&
            filteredProjects.length === 0 && (
              <div className="rounded-2xl border border-white/[0.07] bg-[#111827] px-5 py-12 text-center">
                <Search size={28} className="mx-auto text-slate-500" />
                <h3 className="mt-4 font-semibold">No matching projects</h3>
                <p className="mt-2 text-sm text-slate-400">
                  Try another project title, topic or subject.
                </p>
              </div>
            )}

          {/* Truly empty account */}
          {!loading && !error && projects.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#111827] px-5 py-14 text-center">
              <FolderKanban
                size={32}
                className="mx-auto text-slate-500"
              />

              <h3 className="mt-4 text-lg font-semibold">
                Your workspace is ready
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
                Create your first educational video project to begin
                developing topics, research plans, scripts and animations.
              </p>

              <button
                type="button"
                onClick={() => navigate("/projects/new")}
                className="gradient-button mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
              >
                <Plus size={17} />
                Create your first project
              </button>
            </div>
          )}
        </section>

        {/* Workflow */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-semibold">Production pipeline</h2>
            <p className="mt-1 text-sm text-slate-400">
              The stages that take your educational idea to a finished video.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                number: "01",
                title: "Research",
                description: "Understand the topic and develop a research plan.",
                icon: BookOpen,
              },
              {
                number: "02",
                title: "Scriptwriting",
                description: "Create an engaging educational narration.",
                icon: WandSparkles,
              },
              {
                number: "03",
                title: "Storyboarding",
                description: "Plan scenes, illustrations and animations.",
                icon: Layers3,
              },
              {
                number: "04",
                title: "Video production",
                description: "Combine visuals, narration and animation.",
                icon: Video,
              },
            ].map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-white/[0.07] bg-[#111827] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-widest text-purple-300">
                      STAGE {step.number}
                    </span>

                    <Icon size={20} className="text-purple-300" />
                  </div>

                  <h3 className="mt-5 font-semibold">{step.title}</h3>

                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="border-t border-white/[0.06] pt-5 text-center text-xs text-slate-500">
          EduMotion Studio · Intelligent educational video production
        </footer>
      </main>
    </div>
  );
}
