import { useState } from "react";
import {
  CheckCircle2,
  Clapperboard,
  LoaderCircle,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import type { Project } from "../../services/projectService";
import {
  storyboardService,
  type StoryboardScene,
  type StoryboardShot,
  type VideoStoryboard,
} from "../../services/storyboardService";

interface StoryboardWorkspaceProps {
  project: Project;
  onProjectUpdated: (project: Project) => void;
}

function emptyShot(number: number): StoryboardShot {
  return {
    id: `shot-${Date.now()}-${number}`,
    shot_number: number,
    visual_prompt: "",
    composition: "",
    camera_direction: "",
    animation_direction: "",
    on_screen_text: [],
    narration_focus: "",
    duration_seconds: 10,
    assets: [],
  };
}

function emptyScene(order: number): StoryboardScene {
  return {
    id: `storyboard-scene-${Date.now()}-${order}`,
    script_scene_id: "",
    order,
    title: `Scene ${order}`,
    purpose: "",
    narration_summary: "",
    visual_style: "",
    shots: [emptyShot(1)],
    transition: "cut",
    total_duration_seconds: 10,
  };
}

export default function StoryboardWorkspace({
  project,
  onProjectUpdated,
}: StoryboardWorkspaceProps) {
  const [storyboard, setStoryboard] =
    useState<VideoStoryboard | null>(
      project.storyboard ?? null,
    );

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState(false);

  const updateScene = (
    sceneIndex: number,
    patch: Partial<StoryboardScene>,
  ) => {
    if (!storyboard) return;

    const scenes = [...storyboard.scenes];

    scenes[sceneIndex] = {
      ...scenes[sceneIndex],
      ...patch,
    };

    setStoryboard({
      ...storyboard,
      scenes,
    });
  };

  const updateShot = (
    sceneIndex: number,
    shotIndex: number,
    patch: Partial<StoryboardShot>,
  ) => {
    if (!storyboard) return;

    const scenes = [...storyboard.scenes];
    const scene = {
      ...scenes[sceneIndex],
    };

    const shots = [...scene.shots];

    shots[shotIndex] = {
      ...shots[shotIndex],
      ...patch,
    };

    scene.shots = shots;
    scene.total_duration_seconds = shots.reduce(
      (sum, shot) => sum + Number(shot.duration_seconds || 0),
      0,
    );

    scenes[sceneIndex] = scene;

    setStoryboard({
      ...storyboard,
      scenes,
    });
  };

  const generate = async () => {
    try {
      setLoading(true);

      const response =
        await storyboardService.generate(project.id);

      setStoryboard(response.storyboard);

      onProjectUpdated({
        ...project,
        storyboard: response.storyboard,
        storyboard_version:
          response.storyboard_version,
        storyboard_approved:
          response.storyboard_approved,
      });

      toast.success("Storyboard generated successfully.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ??
          "Could not generate storyboard.",
      );
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (!storyboard) return;

    try {
      setSaving(true);

      const response =
        await storyboardService.save(
          project.id,
          storyboard,
        );

      setStoryboard(response.storyboard);

      onProjectUpdated({
        ...project,
        storyboard: response.storyboard,
        storyboard_version:
          response.storyboard_version,
        storyboard_approved:
          response.storyboard_approved,
      });

      toast.success("Storyboard saved successfully.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ??
          "Could not save storyboard.",
      );
    } finally {
      setSaving(false);
    }
  };

  const approve = async () => {
    try {
      setApproving(true);

      const response =
        await storyboardService.approve(
          project.id,
        );

      setStoryboard(response.storyboard);

      onProjectUpdated({
        ...project,
        storyboard: response.storyboard,
        storyboard_version:
          response.storyboard_version,
        storyboard_approved:
          response.storyboard_approved,
      });

      toast.success(
        "Storyboard approved. Visual production is now unlocked.",
      );
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ??
          "Could not approve storyboard.",
      );
    } finally {
      setApproving(false);
    }
  };

  const addScene = () => {
    if (!storyboard) return;

    setStoryboard({
      ...storyboard,
      scenes: [
        ...storyboard.scenes,
        emptyScene(storyboard.scenes.length + 1),
      ],
    });
  };

  const removeScene = (index: number) => {
    if (!storyboard || storyboard.scenes.length <= 1) {
      return;
    }

    const scenes = storyboard.scenes
      .filter((_, sceneIndex) => sceneIndex !== index)
      .map((scene, sceneIndex) => ({
        ...scene,
        order: sceneIndex + 1,
      }));

    setStoryboard({
      ...storyboard,
      scenes,
    });
  };

  const addShot = (sceneIndex: number) => {
    if (!storyboard) return;

    const scene = storyboard.scenes[sceneIndex];

    if (scene.shots.length >= 8) {
      toast.error("A scene can contain at most 8 shots.");
      return;
    }

    const shot = emptyShot(scene.shots.length + 1);

    updateScene(sceneIndex, {
      shots: [
        ...scene.shots,
        shot,
      ],
      total_duration_seconds:
        scene.total_duration_seconds +
        shot.duration_seconds,
    });
  };

  const removeShot = (
    sceneIndex: number,
    shotIndex: number,
  ) => {
    if (!storyboard) return;

    const scene = storyboard.scenes[sceneIndex];

    if (scene.shots.length <= 1) {
      toast.error(
        "Each storyboard scene needs at least one shot.",
      );
      return;
    }

    const shots = scene.shots
      .filter((_, index) => index !== shotIndex)
      .map((shot, index) => ({
        ...shot,
        shot_number: index + 1,
      }));

    updateScene(sceneIndex, {
      shots,
      total_duration_seconds: shots.reduce(
        (sum, shot) =>
          sum + Number(shot.duration_seconds || 0),
        0,
      ),
    });
  };

  if (!project.script_approved) {
    return (
      <section className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-6">
        <h2 className="text-lg font-semibold text-amber-200">
          Storyboarding is locked
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Approve the video script before creating the
          storyboard.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-white/[0.07] bg-[#111827] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Clapperboard
                size={20}
                className="text-purple-300"
              />

              <h2 className="text-xl font-semibold">
                Storyboard
              </h2>
            </div>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Turn the approved script into production-ready
              visual scenes and shots.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!storyboard && (
              <button
                type="button"
                onClick={generate}
                disabled={loading}
                className="gradient-button inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {loading ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Sparkles size={17} />
                )}

                {loading
                  ? "Generating..."
                  : "Generate Storyboard"}
              </button>
            )}

            {storyboard && (
              <>
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm font-medium transition hover:bg-white/10 disabled:opacity-50"
                >
                  {saving ? (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  Save
                </button>

                <button
                  type="button"
                  onClick={approve}
                  disabled={
                    approving ||
                    project.storyboard_approved
                  }
                  className="gradient-button inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                >
                  {approving ? (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}

                  {project.storyboard_approved
                    ? "Approved"
                    : "Approve Storyboard"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {storyboard && (
        <>
          <div className="rounded-2xl border border-white/[0.07] bg-[#111827] p-6">
            <h3 className="text-lg font-semibold">
              Global visual direction
            </h3>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {[
                ["title", "Storyboard title"],
                [
                  "global_style",
                  "Global visual style",
                ],
                [
                  "visual_direction",
                  "Visual direction",
                ],
                [
                  "color_and_lighting",
                  "Color & lighting",
                ],
                ["typography", "Typography"],
              ].map(([key, label]) => (
                <div
                  key={key}
                  className={
                    key === "title"
                      ? ""
                      : "lg:col-span-1"
                  }
                >
                  <label className="text-xs font-medium text-slate-400">
                    {label}
                  </label>

                  <textarea
                    value={
                      storyboard[
                        key as keyof VideoStoryboard
                      ] as string
                    }
                    onChange={(event) =>
                      setStoryboard({
                        ...storyboard,
                        [key]: event.target.value,
                      })
                    }
                    rows={key === "title" ? 2 : 3}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3 text-sm text-white outline-none transition focus:border-purple-400/40"
                  />
                </div>
              ))}
            </div>
          </div>

          {storyboard.scenes.map(
            (scene, sceneIndex) => (
              <div
                key={scene.id}
                className="rounded-2xl border border-white/[0.07] bg-[#111827] p-6"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-widest text-purple-300">
                      Scene {scene.order}
                    </span>

                    <h3 className="mt-1 text-lg font-semibold">
                      {scene.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      removeScene(sceneIndex)
                    }
                    className="inline-flex items-center gap-2 self-start rounded-lg border border-red-400/10 bg-red-400/5 px-3 py-2 text-xs text-red-300 transition hover:bg-red-400/10"
                  >
                    <Trash2 size={14} />
                    Remove scene
                  </button>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  <input
                    value={scene.title}
                    onChange={(event) =>
                      updateScene(sceneIndex, {
                        title: event.target.value,
                      })
                    }
                    className="rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                    placeholder="Scene title"
                  />

                  <input
                    value={scene.transition}
                    onChange={(event) =>
                      updateScene(sceneIndex, {
                        transition:
                          event.target.value,
                      })
                    }
                    className="rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                    placeholder="Transition"
                  />

                  <textarea
                    value={scene.purpose}
                    onChange={(event) =>
                      updateScene(sceneIndex, {
                        purpose: event.target.value,
                      })
                    }
                    rows={3}
                    className="rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                    placeholder="Scene purpose"
                  />

                  <textarea
                    value={scene.narration_summary}
                    onChange={(event) =>
                      updateScene(sceneIndex, {
                        narration_summary:
                          event.target.value,
                      })
                    }
                    rows={3}
                    className="rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                    placeholder="Narration summary"
                  />

                  <textarea
                    value={scene.visual_style}
                    onChange={(event) =>
                      updateScene(sceneIndex, {
                        visual_style:
                          event.target.value,
                      })
                    }
                    rows={3}
                    className="lg:col-span-2 rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                    placeholder="Visual style"
                  />
                </div>

                <div className="mt-7 flex items-center justify-between">
                  <h4 className="font-semibold">
                    Shots
                  </h4>

                  <button
                    type="button"
                    onClick={() =>
                      addShot(sceneIndex)
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-purple-400/20 bg-purple-500/10 px-3 py-2 text-xs font-medium text-purple-200"
                  >
                    <Plus size={14} />
                    Add shot
                  </button>
                </div>

                <div className="mt-4 space-y-4">
                  {scene.shots.map(
                    (shot, shotIndex) => (
                      <div
                        key={shot.id}
                        className="rounded-xl border border-white/[0.07] bg-[#0b1120] p-5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                            Shot {shot.shot_number}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              removeShot(
                                sceneIndex,
                                shotIndex,
                              )
                            }
                            className="text-red-300"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div className="mt-4 grid gap-4 lg:grid-cols-2">
                          <textarea
                            value={
                              shot.visual_prompt
                            }
                            onChange={(event) =>
                              updateShot(
                                sceneIndex,
                                shotIndex,
                                {
                                  visual_prompt:
                                    event.target.value,
                                },
                              )
                            }
                            rows={4}
                            className="lg:col-span-2 rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                            placeholder="Visual prompt"
                          />

                          <textarea
                            value={
                              shot.composition
                            }
                            onChange={(event) =>
                              updateShot(
                                sceneIndex,
                                shotIndex,
                                {
                                  composition:
                                    event.target.value,
                                },
                              )
                            }
                            rows={3}
                            className="rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                            placeholder="Composition"
                          />

                          <textarea
                            value={
                              shot.camera_direction
                            }
                            onChange={(event) =>
                              updateShot(
                                sceneIndex,
                                shotIndex,
                                {
                                  camera_direction:
                                    event.target.value,
                                },
                              )
                            }
                            rows={3}
                            className="rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                            placeholder="Camera direction"
                          />

                          <textarea
                            value={
                              shot.animation_direction
                            }
                            onChange={(event) =>
                              updateShot(
                                sceneIndex,
                                shotIndex,
                                {
                                  animation_direction:
                                    event.target.value,
                                },
                              )
                            }
                            rows={3}
                            className="rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                            placeholder="Animation direction"
                          />

                          <textarea
                            value={
                              shot.narration_focus
                            }
                            onChange={(event) =>
                              updateShot(
                                sceneIndex,
                                shotIndex,
                                {
                                  narration_focus:
                                    event.target.value,
                                },
                              )
                            }
                            rows={3}
                            className="rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                            placeholder="Narration focus"
                          />

                          <input
                            type="number"
                            min={1}
                            max={3600}
                            value={
                              shot.duration_seconds
                            }
                            onChange={(event) =>
                              updateShot(
                                sceneIndex,
                                shotIndex,
                                {
                                  duration_seconds:
                                    Number(
                                      event.target
                                        .value,
                                    ) || 1,
                                },
                              )
                            }
                            className="rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm outline-none focus:border-purple-400/40"
                            placeholder="Duration"
                          />
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            ),
          )}

          <button
            type="button"
            onClick={addScene}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium transition hover:bg-white/[0.08]"
          >
            <Plus size={16} />
            Add scene
          </button>
        </>
      )}
    </section>
  );
}