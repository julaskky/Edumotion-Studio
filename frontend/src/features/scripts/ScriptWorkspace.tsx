
import { useEffect, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Film,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import type {
  Project,
  ScriptScene,
  VideoScript,
} from "../../services/projectService";
import { projectService } from "../../services/projectService";
import { scriptService } from "../../services/scriptService";

interface Props {
  project: Project;
  onProjectUpdated: (project: Project) => void;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as { response?: { data?: { detail?: string } } }
    ).response;
    return response?.data?.detail || fallback;
  }
  return fallback;
}

function newScene(order: number): ScriptScene {
  return {
    id: `scene-${Date.now()}`,
    order,
    title: `New scene ${order}`,
    purpose: "",
    narration: "",
    visual_direction: "",
    animation_direction: "",
    on_screen_text: [],
    duration_seconds: 45,
    transition: "cut",
  };
}

export default function ScriptWorkspace({
  project,
  onProjectUpdated,
}: Props) {
  const [script, setScript] = useState<VideoScript | null>(
    project.script,
  );
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [instructions, setInstructions] = useState<Record<string, string>>(
    {},
  );

  useEffect(() => {
    setScript(project.script);
  }, [project.script]);

  const refreshProject = async () => {
    const updated = await projectService.get(project.id);
    onProjectUpdated(updated);
    setScript(updated.script);
  };

  const generate = async () => {
    setBusy(true);
    try {
      const result = await scriptService.generate(project.id);
      setScript(result.script);
      await refreshProject();
      toast.success("Educational video script generated and saved.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to generate the video script."),
      );
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!script) return;

    setSaving(true);
    try {
      const result = await scriptService.save(project.id, script);
      setScript(result.script);
      await refreshProject();
      toast.success("Script saved successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save the script."));
    } finally {
      setSaving(false);
    }
  };

  const approve = async () => {
    if (!script) return;

    setBusy(true);
    try {
      await scriptService.save(project.id, script);
      await scriptService.approve(project.id);
      await refreshProject();
      toast.success("Script approved. Stage 6 is now unlocked.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to approve the script."));
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async (scene: ScriptScene) => {
    setRegenerating(scene.id);
    try {
      const result = await scriptService.regenerateScene(
        project.id,
        scene.id,
        instructions[scene.id],
      );
      setScript(result.script);
      await refreshProject();
      toast.success(`Scene ${scene.order} regenerated.`);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to regenerate this scene."),
      );
    } finally {
      setRegenerating(null);
    }
  };

  const updateScene = (
    sceneId: string,
    field: keyof ScriptScene,
    value: string | number | string[],
  ) => {
    setScript((current) => {
      if (!current) return current;

      return {
        ...current,
        scenes: current.scenes.map((scene) =>
          scene.id === sceneId
            ? { ...scene, [field]: value }
            : scene,
        ),
      };
    });
  };

  const addScene = () => {
    setScript((current) => {
      if (!current) return current;
      const scene = newScene(current.scenes.length + 1);
      return { ...current, scenes: [...current.scenes, scene] };
    });
  };

  const removeScene = (sceneId: string) => {
    setScript((current) => {
      if (!current) return current;

      return {
        ...current,
        scenes: current.scenes
          .filter((scene) => scene.id !== sceneId)
          .map((scene, index) => ({ ...scene, order: index + 1 })),
      };
    });
  };

  const moveScene = (sceneId: string, direction: -1 | 1) => {
    setScript((current) => {
      if (!current) return current;

      const scenes = [...current.scenes];
      const index = scenes.findIndex((scene) => scene.id === sceneId);
      const target = index + direction;

      if (index < 0 || target < 0 || target >= scenes.length) {
        return current;
      }

      [scenes[index], scenes[target]] = [scenes[target], scenes[index]];

      return {
        ...current,
        scenes: scenes.map((scene, i) => ({ ...scene, order: i + 1 })),
      };
    });
  };

  const updateScript = (field: keyof VideoScript, value: unknown) => {
    setScript((current) =>
      current ? { ...current, [field]: value } : current,
    );
  };

  const canGenerate =
    project.ai_analysis_approved &&
    project.research_plan_approved &&
    project.research_approved &&
    Boolean(project.research_report);

  const totalSeconds =
    script?.scenes.reduce(
      (total, scene) => total + Number(scene.duration_seconds || 0),
      0,
    ) || 0;

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;
    return `${minutes}:${String(remaining).padStart(2, "0")}`;
  };

  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-violet-300/15 bg-[#10131b]">
      <div className="border-b border-white/[.07] bg-gradient-to-r from-[#1b1930] to-[#111522] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/10 text-violet-300">
              <BookOpen size={21} />
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[.2em] text-violet-300">
                Stage 5
              </div>
              <h2 className="font-display mt-1 text-xl font-semibold">
                AI scriptwriting workspace
              </h2>
            </div>
          </div>

          {project.script_approved ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">
              <CheckCircle2 size={14} />
              Script approved
            </span>
          ) : (
            <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-slate-400">
              {script ? "Draft script" : "Awaiting generation"}
            </span>
          )}
        </div>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-400">
          Turn the approved research into a complete educational video
          script, with scene narration, visual directions and animation
          instructions.
        </p>

        {!canGenerate && (
          <div className="mt-5 rounded-xl border border-amber-400/15 bg-amber-400/[.05] p-4 text-xs leading-6 text-amber-200/80">
            Approve topic analysis, research plan and research brief in
            the earlier stages before generating a script.
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            onClick={() => void generate()}
            disabled={!canGenerate || busy || saving || Boolean(regenerating)}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-400 px-4 py-3 text-sm font-semibold text-[#11111a] transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {script ? "Regenerate full script" : "Generate video script"}
          </button>

          {script && (
            <>
              <button
                onClick={() => void save()}
                disabled={saving || busy || Boolean(regenerating)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm text-white hover:bg-white/[.08] disabled:opacity-40"
              >
                {saving ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Save script
              </button>

              <button
                onClick={() => void approve()}
                disabled={
                  busy ||
                  saving ||
                  Boolean(regenerating) ||
                  project.script_approved
                }
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300 hover:bg-emerald-400/15 disabled:opacity-40"
              >
                <Check size={16} />
                {project.script_approved ? "Approved" : "Approve script"}
              </button>
            </>
          )}
        </div>
      </div>

      {script && (
        <div className="p-5 sm:p-7">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[.07] bg-white/[.025] p-4">
              <Film size={17} className="text-violet-300" />
              <div className="mt-3 text-xl font-semibold">
                {script.scenes.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Scenes</div>
            </div>
            <div className="rounded-xl border border-white/[.07] bg-white/[.025] p-4">
              <Clock3 size={17} className="text-violet-300" />
              <div className="mt-3 text-xl font-semibold">
                {formatTime(totalSeconds)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Total estimated scene time
              </div>
            </div>
            <div className="rounded-xl border border-white/[.07] bg-white/[.025] p-4">
              <RefreshCw size={17} className="text-violet-300" />
              <div className="mt-3 text-xl font-semibold">
                v{project.script_version}
              </div>
              <div className="mt-1 text-xs text-slate-500">Saved version</div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-400">
                Video title
              </label>
              <input
                value={script.title}
                onChange={(event) =>
                  updateScript("title", event.target.value)
                }
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#090d15] px-4 py-3 text-sm text-white outline-none focus:border-violet-300/40"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">
                Introduction
              </label>
              <textarea
                value={script.introduction}
                onChange={(event) =>
                  updateScript("introduction", event.target.value)
                }
                rows={3}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#090d15] px-4 py-3 text-sm leading-6 text-slate-200 outline-none focus:border-violet-300/40"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">
                Learning objectives (one per line)
              </label>
              <textarea
                value={script.learning_objectives.join("\n")}
                onChange={(event) =>
                  updateScript(
                    "learning_objectives",
                    event.target.value.split("\n"),
                  )
                }
                rows={3}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#090d15] px-4 py-3 text-sm leading-6 text-slate-200 outline-none focus:border-violet-300/40"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold">
                Script scenes
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Edit narration, visuals and animation instructions.
              </p>
            </div>
            <button
              onClick={addScene}
              className="inline-flex items-center gap-2 rounded-lg border border-violet-300/20 bg-violet-300/[.07] px-3 py-2 text-xs text-violet-200 hover:bg-violet-300/[.12]"
            >
              <Plus size={15} />
              Add scene
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {script.scenes.map((scene, index) => {
              const isExpanded = expanded === scene.id;

              return (
                <article
                  key={scene.id}
                  className="overflow-hidden rounded-xl border border-white/[.08] bg-[#0b0f17]"
                >
                  <div className="flex flex-wrap items-center gap-3 p-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-300/10 text-xs font-semibold text-violet-300">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-white">
                        {scene.title}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatTime(scene.duration_seconds)} · {scene.transition}
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        setExpanded(isExpanded ? null : scene.id)
                      }
                      className="rounded-lg p-2 text-slate-400 hover:bg-white/[.06] hover:text-white"
                      aria-label={isExpanded ? "Collapse scene" : "Expand scene"}
                    >
                      {isExpanded ? (
                        <ChevronUp size={17} />
                      ) : (
                        <ChevronDown size={17} />
                      )}
                    </button>
                    <button
                      onClick={() => moveScene(scene.id, -1)}
                      disabled={index === 0}
                      className="rounded-lg p-2 text-slate-500 hover:bg-white/[.06] disabled:opacity-20"
                      aria-label="Move scene up"
                    >
                      <ChevronUp size={17} />
                    </button>
                    <button
                      onClick={() => moveScene(scene.id, 1)}
                      disabled={index === script.scenes.length - 1}
                      className="rounded-lg p-2 text-slate-500 hover:bg-white/[.06] disabled:opacity-20"
                      aria-label="Move scene down"
                    >
                      <ChevronDown size={17} />
                    </button>
                    <button
                      onClick={() => removeScene(scene.id)}
                      className="rounded-lg p-2 text-rose-400/70 hover:bg-rose-400/10 hover:text-rose-300"
                      aria-label="Delete scene"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="space-y-4 border-t border-white/[.07] p-4">
                      <div>
                        <label className="text-xs text-slate-400">Scene title</label>
                        <input
                          value={scene.title}
                          onChange={(event) =>
                            updateScene(scene.id, "title", event.target.value)
                          }
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-300/40"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-slate-400">Scene purpose</label>
                        <textarea
                          value={scene.purpose}
                          onChange={(event) =>
                            updateScene(scene.id, "purpose", event.target.value)
                          }
                          rows={2}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-violet-300/40"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-slate-400">Narration</label>
                        <textarea
                          value={scene.narration}
                          onChange={(event) =>
                            updateScene(scene.id, "narration", event.target.value)
                          }
                          rows={5}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm leading-6 text-slate-200 outline-none focus:border-violet-300/40"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-slate-400">Visual direction</label>
                        <textarea
                          value={scene.visual_direction}
                          onChange={(event) =>
                            updateScene(scene.id, "visual_direction", event.target.value)
                          }
                          rows={3}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm leading-6 text-slate-200 outline-none focus:border-violet-300/40"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-slate-400">Animation direction</label>
                        <textarea
                          value={scene.animation_direction}
                          onChange={(event) =>
                            updateScene(scene.id, "animation_direction", event.target.value)
                          }
                          rows={3}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm leading-6 text-slate-200 outline-none focus:border-violet-300/40"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-slate-400">
                          On-screen text (one item per line)
                        </label>
                        <textarea
                          value={scene.on_screen_text.join("\n")}
                          onChange={(event) =>
                            updateScene(
                              scene.id,
                              "on_screen_text",
                              event.target.value.split("\n"),
                            )
                          }
                          rows={2}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-violet-300/40"
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="text-xs text-slate-400">
                            Duration (seconds)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={1800}
                            value={scene.duration_seconds}
                            onChange={(event) =>
                              updateScene(
                                scene.id,
                                "duration_seconds",
                                Math.max(1, Number(event.target.value)),
                              )
                            }
                            className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-300/40"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-400">
                            Transition
                          </label>
                          <select
                            value={scene.transition}
                            onChange={(event) =>
                              updateScene(scene.id, "transition", event.target.value)
                            }
                            className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm text-white outline-none focus:border-violet-300/40"
                          >
                            <option value="cut">Cut</option>
                            <option value="fade">Fade</option>
                            <option value="dissolve">Dissolve</option>
                            <option value="wipe">Wipe</option>
                            <option value="zoom">Zoom</option>
                          </select>
                        </div>
                      </div>

                      <div className="border-t border-white/[.06] pt-4">
                        <label className="text-xs text-slate-400">
                          Optional regeneration instructions
                        </label>
                        <textarea
                          value={instructions[scene.id] || ""}
                          onChange={(event) =>
                            setInstructions((current) => ({
                              ...current,
                              [scene.id]: event.target.value,
                            }))
                          }
                          placeholder="e.g. Make the explanation simpler and add a practical example."
                          rows={2}
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#101521] px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-violet-300/40"
                        />
                        <button
                          onClick={() => void regenerate(scene)}
                          disabled={Boolean(regenerating) || saving || busy}
                          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-violet-300/20 bg-violet-300/[.07] px-3 py-2.5 text-xs font-medium text-violet-200 hover:bg-violet-300/[.12] disabled:opacity-40"
                        >
                          {regenerating === scene.id ? (
                            <LoaderCircle size={14} className="animate-spin" />
                          ) : (
                            <RefreshCw size={14} />
                          )}
                          Regenerate this scene
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="mt-6">
            <label className="text-xs font-medium text-slate-400">
              Conclusion
            </label>
            <textarea
              value={script.conclusion}
              onChange={(event) =>
                updateScript("conclusion", event.target.value)
              }
              rows={4}
              className="mt-2 w-full rounded-xl border border-white/10 bg-[#090d15] px-4 py-3 text-sm leading-6 text-slate-200 outline-none focus:border-violet-300/40"
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => void save()}
              disabled={saving || busy || Boolean(regenerating)}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-400 px-5 py-3 text-sm font-semibold text-[#11111a] hover:bg-violet-300 disabled:opacity-40"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save changes
            </button>

            <button
              onClick={() => void approve()}
              disabled={
                busy ||
                saving ||
                Boolean(regenerating) ||
                project.script_approved
              }
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-5 py-3 text-sm font-medium text-emerald-300 hover:bg-emerald-400/15 disabled:opacity-40"
            >
              <CheckCircle2 size={16} />
              {project.script_approved ? "Script approved" : "Approve script"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
