
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowUpRight, Clapperboard, Clock3,
  FolderOpen, LoaderCircle, Plus, Search, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { projectService, type Project } from "../services/projectService";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadProjects = useCallback(async () => {
    try {
      const data = await projectService.list();
      setProjects(data);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const archiveProject = async (project: Project) => {
    if (!window.confirm(`Archive "${project.title}"?`)) return;

    try {
      await projectService.archive(project.id);
      setProjects((previous) => previous.filter((item) => item.id !== project.id));
      toast.success("Project archived.");
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Unable to archive project.");
    }
  };

  const filteredProjects = projects.filter((project) =>
    `${project.title} ${project.topic} ${project.subject || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const statusClass = (status: string) => {
    if (status === "completed") return "bg-emerald-400/10 text-emerald-300";
    if (status === "processing" || status === "in_progress") return "bg-amber-400/10 text-amber-300";
    if (status === "failed") return "bg-rose-400/10 text-rose-300";
    return "bg-violet-400/10 text-violet-300";
  };

  return (
    <div className="min-h-screen bg-[#090b10] px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-white">
          <ArrowLeft size={16} /> Dashboard
        </Link>

        <div className="mt-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Your creative library</div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">My projects</h1>
            <p className="mt-3 text-sm text-slate-500">Manage your educational video projects in one place.</p>
          </div>
          <Link to="/projects/new" className="gradient-button inline-flex items-center justify-center rounded-xl px-5 py-3.5 text-sm font-semibold">
            <Plus size={17} className="mr-2" /> New project
          </Link>
        </div>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              className="input-field pl-11"
              placeholder="Search your projects..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="text-xs text-slate-500">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-28 text-violet-300">
            <LoaderCircle className="animate-spin" size={28} />
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/[.07] bg-[#10131b] px-6 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[.07] bg-white/[.025] text-slate-500">
              <FolderOpen size={27} />
            </div>
            <h2 className="font-display mt-5 text-lg font-semibold">
              {search ? "No matching projects" : "Your creative library is empty"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {search
                ? "Try another search term."
                : "Start with an educational topic and turn it into a complete video project."}
            </p>
            {!search && (
              <Link to="/projects/new" className="gradient-button mt-6 inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold">
                <Plus size={16} className="mr-2" /> Create your first project
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <article key={project.id} className="group rounded-2xl border border-white/[.07] bg-[#10131b] p-5 transition hover:border-violet-400/25">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-300/10 bg-violet-300/[.07] text-violet-300">
                    <Clapperboard size={20} />
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-semibold capitalize ${statusClass(project.status)}`}>
                    {project.status.replaceAll("_", " ")}
                  </span>
                </div>

                <h2 className="font-display mt-5 line-clamp-2 text-lg font-semibold">{project.title}</h2>
                <p className="mt-2 line-clamp-3 min-h-[60px] text-xs leading-6 text-slate-500">{project.topic}</p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {project.subject && (
                    <span className="rounded-lg border border-white/[.07] px-2.5 py-1.5 text-[10px] text-slate-400">{project.subject}</span>
                  )}
                  <span className="rounded-lg border border-white/[.07] px-2.5 py-1.5 text-[10px] text-slate-400 capitalize">{project.video_style}</span>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/[.06] pt-4">
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <Clock3 size={13} />
                    {project.target_duration_minutes} min · {new Date(project.updated_at).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => archiveProject(project)}
                      title="Archive project"
                      className="rounded-lg p-2 text-slate-600 transition hover:bg-rose-400/10 hover:text-rose-300"
                    >
                      <Trash2 size={15} />
                    </button>
                    <Link
                      to={`/projects/${project.id}`}
                      title="Open project"
                      className="rounded-lg p-2 text-violet-300 transition hover:bg-violet-400/10"
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
