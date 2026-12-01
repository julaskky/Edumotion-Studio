
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Clapperboard,
  Film,
  LoaderCircle,
  Lock,
  Mic2,
  Palette,
  Search,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import {
  projectService,
  type Project,
} from "../services/projectService";

import AIWorkspace from "../features/ai/AIWorkspace";
import ResearchWorkspace from "../features/research/ResearchWorkspace";
import ScriptWorkspace from "../features/scripts/ScriptWorkspace";
import StoryboardWorkspace from "../features/storyboards/StoryboardWorkspace";
import VisualProductionWorkspace from "../features/visuals/VisualProductionWorkspace";

const stages = [
  {
    title: "AI topic understanding",
    description:
      "Analyse the scenario, identify key concepts and establish learning objectives.",
    icon: Sparkles,
  },
  {
    title: "Research",
    description:
      "Discover relevant academic sources and establish an evidence-based foundation.",
    icon: Search,
  },
  {
    title: "Scriptwriting",
    description:
      "Transform the approved research into a clear and engaging educational script.",
    icon: BookOpen,
  },
  {
    title: "Storyboarding",
    description:
      "Organise the approved script into scenes with visual descriptions and narration.",
    icon: Palette,
  },
  {
    title: "Visual production",
    description:
      "Generate illustrations, animations and visual assets for each scene.",
    icon: Film,
  },
  {
    title: "Narration",
    description:
      "Generate voice narration and synchronised subtitles.",
    icon: Mic2,
  },
  {
    title: "Final production",
    description:
      "Compose the scenes, render the video and prepare the finished MP4.",
    icon: Clapperboard,
  },
];

type ProductionProject = Project & {
  storyboard_approved?: boolean;
  visuals_approved?: boolean;
  visuals_version?: number;
};

export default function ProjectDetailsPage() {
  const { projectId } = useParams();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadProject = async () => {
      try {
        const data = await projectService.get(Number(projectId));

        if (active) {
          setProject(data);
        }
      } catch (error: unknown) {
        let message = "Unable to load this project.";

        if (
          typeof error === "object" &&
          error !== null &&
          "response" in error
        ) {
          const response = (
            error as {
              response?: { data?: { detail?: string } };
            }
          ).response;

          message = response?.data?.detail || message;
        }

        if (active) {
          toast.error(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    if (
      projectId &&
      Number.isInteger(Number(projectId)) &&
      Number(projectId) > 0
    ) {
      void loadProject();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [projectId]);

  const refreshProject = async () => {
    if (!projectId) return;

    try {
      const updatedProject = await projectService.get(Number(projectId));
      setProject(updatedProject);
    } catch {
      toast.error("Unable to refresh project information.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090b10] text-violet-300">
        <LoaderCircle size={28} className="animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090b10] px-6 text-center">
        <h1 className="font-display text-2xl font-semibold">
          Project not found
        </h1>

        <p className="mt-3 text-sm text-slate-500">
          This project may have been removed or may not belong to your account.
        </p>

        <Link
          to="/projects"
          className="mt-6 text-sm text-violet-300 hover:text-violet-200"
        >
          Return to projects
        </Link>
      </div>
    );
  }

  const productionProject = project as ProductionProject;

  // Stage completion
  const stage3Complete =
    project.ai_analysis_approved &&
    project.research_plan_approved;

  const stage4Complete = Boolean(project.research_approved);
  const stage5Complete = Boolean(project.script_approved);
  const stage6Complete = Boolean(productionProject.storyboard_approved);
  const stage7Complete = Boolean(productionProject.visuals_approved);

  // Determine the next stage that requires attention.
  const currentStageIndex = !stage3Complete
    ? 0
    : !stage4Complete
      ? 1
      : !stage5Complete
        ? 2
        : !stage6Complete
          ? 3
          : !stage7Complete
            ? 4
            : 5;

  return (
    <div className="min-h-screen bg-[#090b10] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          My projects
        </Link>

        {/* PROJECT HEADER */}
        <div className="mt-9 rounded-2xl border border-violet-300/15 bg-gradient-to-br from-[#1a1730] via-[#111522] to-[#10131b] p-7 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-200">
              <Sparkles size={13} />
              Project workspace
            </span>

            <span className="rounded-full bg-violet-300/10 px-3 py-1.5 text-xs capitalize text-violet-200">
              {project.status}
            </span>
          </div>

          <h1 className="font-display mt-7 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">
            {project.title}
          </h1>

          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-400">
            {project.topic}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {[
              project.subject || "Subject not specified",
              project.target_audience || "General audience",
              `${project.target_duration_minutes} minutes`,
              project.video_style,
            ].map((item) => (
              <span
                key={item}
                className="rounded-lg border border-white/10 bg-white/[.04] px-3 py-2 text-xs capitalize text-slate-300"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* ADDITIONAL INSTRUCTIONS */}
        {project.description && (
          <section className="mt-6 rounded-2xl border border-white/[.07] bg-[#10131b] p-6">
            <h2 className="font-display text-base font-semibold">
              Additional instructions
            </h2>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-400">
              {project.description}
            </p>
          </section>
        )}

        {/* STAGE 3: AI TOPIC UNDERSTANDING */}
        <AIWorkspace
          project={project}
          onProjectUpdated={setProject}
        />

        {/* STAGE 4: RESEARCH */}
        <ResearchWorkspace
          project={project}
          onProjectUpdated={setProject}
        />

        {/* STAGE 5: SCRIPTWRITING */}
        <ScriptWorkspace
          project={project}
          onProjectUpdated={setProject}
        />

        {/* STAGE 6: STORYBOARDING */}
        <StoryboardWorkspace
          project={project}
          onProjectUpdated={setProject}
        />

        {/* STAGE 7: VISUAL PRODUCTION */}
        <VisualProductionWorkspace
          project={productionProject}
          onProjectUpdated={refreshProject}
        />

        {/* PRODUCTION PIPELINE */}
        <section className="mt-14">
          <div className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">
            Production pipeline
          </div>

          <h2 className="font-display mt-2 text-2xl font-semibold">
            From idea to finished video
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
            Your scenario moves through topic understanding, research,
            scriptwriting, storyboarding, visual production, narration
            and final video rendering.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {stages.map((stage, index) => {
              const Icon = stage.icon;

              const completionByStage = [
                stage3Complete,
                stage4Complete,
                stage5Complete,
                stage6Complete,
                stage7Complete,
                false,
                false,
              ];

              const isCompleted = Boolean(completionByStage[index]);
              const isCurrent = index === currentStageIndex;
              const isLocked = !isCompleted && index > currentStageIndex;

              return (
                <div
                  key={stage.title}
                  className={`flex gap-4 rounded-2xl border p-5 ${
                    isCompleted
                      ? "border-emerald-400/20 bg-emerald-400/[.04]"
                      : isCurrent
                        ? "border-violet-300/20 bg-violet-300/[.04]"
                        : "border-white/[.07] bg-[#10131b]"
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                      isCompleted
                        ? "border-emerald-400/20 bg-emerald-400/[.07] text-emerald-400"
                        : isCurrent
                          ? "border-violet-300/20 bg-violet-300/[.07] text-violet-300"
                          : "border-white/[.07] bg-white/[.03] text-slate-600"
                    }`}
                  >
                    {isLocked ? (
                      <Lock size={19} />
                    ) : (
                      <Icon size={20} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] text-slate-600">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <h3
                        className={`text-sm font-semibold ${
                          isLocked ? "text-slate-500" : "text-white"
                        }`}
                      >
                        {stage.title}
                      </h3>

                      {isCompleted && (
                        <span className="text-[9px] font-semibold uppercase text-emerald-400">
                          Approved
                        </span>
                      )}

                      {isCurrent && (
                        <span className="text-[9px] font-semibold uppercase text-violet-300">
                          Current stage
                        </span>
                      )}

                      {isLocked && (
                        <span className="text-[9px] font-semibold uppercase text-slate-600">
                          Locked
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      {stage.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* PIPELINE STATUS */}
          {stage3Complete && stage4Complete && !stage5Complete && (
            <div className="mt-5 rounded-xl border border-violet-300/15 bg-violet-300/[.04] p-4">
              <p className="text-sm font-medium text-violet-300">
                Topic understanding and research approved
              </p>

              <p className="mt-1 text-xs leading-6 text-slate-500">
                Your project is ready for scriptwriting. Generate and approve
                the educational video script to unlock Storyboarding.
              </p>
            </div>
          )}

          {stage5Complete && !stage6Complete && (
            <div className="mt-5 rounded-xl border border-violet-300/15 bg-violet-300/[.04] p-4">
              <p className="text-sm font-medium text-violet-300">
                Script approved successfully
              </p>

              <p className="mt-1 text-xs leading-6 text-slate-500">
                Your approved script is ready for storyboarding. Generate
                and approve the storyboard to unlock Visual Production.
              </p>
            </div>
          )}

          {stage6Complete && !stage7Complete && (
            <div className="mt-5 rounded-xl border border-violet-300/15 bg-violet-300/[.04] p-4">
              <p className="text-sm font-medium text-violet-300">
                Storyboard approved
              </p>

              <p className="mt-1 text-xs leading-6 text-slate-500">
                Your storyboard is ready for visual production. Generate or
                upload an image for every storyboard shot, select the visuals,
                and approve them to unlock the next stage.
              </p>
            </div>
          )}

          {stage7Complete && (
            <div className="mt-5 rounded-xl border border-emerald-400/15 bg-emerald-400/[.04] p-4">
              <p className="text-sm font-medium text-emerald-300">
                Visual production approved successfully
              </p>

              <p className="mt-1 text-xs leading-6 text-slate-500">
                Your visual assets are approved. The project is ready for
                narration and subtitle production.
              </p>
            </div>
          )}
        </section>

        {/* PROJECT INFORMATION */}
        <div className="mt-8 rounded-2xl border border-white/[.07] bg-[#10131b] p-6">
          <h3 className="font-display font-semibold">
            Project information
          </h3>

          <div className="mt-4 grid gap-4 text-xs text-slate-500 sm:grid-cols-2">
            <div>
              <span className="block text-slate-600">Project ID</span>
              <span className="mt-1 block text-slate-300">
                #{project.id}
              </span>
            </div>

            <div>
              <span className="block text-slate-600">Last updated</span>
              <span className="mt-1 block text-slate-300">
                {new Date(project.updated_at).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
