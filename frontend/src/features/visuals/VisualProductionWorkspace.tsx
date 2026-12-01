
import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";

import {
  visualService,
  type VisualAsset,
  type VisualWorkspace,
} from "../../services/visualService";

interface VisualProductionWorkspaceProps {
  project: {
    id: number;
    storyboard_approved?: boolean;
    visuals_approved?: boolean;
  };
  onProjectUpdated: () => void;
}

export default function VisualProductionWorkspace({
  project,
  onProjectUpdated,
}: VisualProductionWorkspaceProps) {
  const [workspace, setWorkspace] = useState<VisualWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingAll, setGeneratingAll] = useState(false);
  const [busyShot, setBusyShot] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<number, string>>({});

  const loadWorkspace = useCallback(async () => {
    setLoading(true);

    try {
      const data = await visualService.getWorkspace(project.id);
      setWorkspace(data);

      const assets = data.shots.flatMap((shot) => shot.assets);
      const urls: Record<number, string> = {};

      await Promise.all(
        assets.map(async (asset) => {
          try {
            urls[asset.id] = await visualService.getImage(asset);
          } catch {
            // Keep the fallback preview if the asset cannot be loaded.
          }
        }),
      );

      setImageUrls((previous) => {
        Object.values(previous).forEach((url) => URL.revokeObjectURL(url));
        return urls;
      });
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not load visual workspace.",
      );
    } finally {
      setLoading(false);
    }
  }, [project.id]);

  useEffect(() => {
    void loadWorkspace();

    return () => {
      Object.values(imageUrls).forEach((url) => URL.revokeObjectURL(url));
    };
    // Workspace refresh is controlled by loadWorkspace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadWorkspace]);

  const handleGenerateAll = async () => {
    setGeneratingAll(true);

    try {
      const result = await visualService.generateAll(project.id);

      await loadWorkspace();

      if (result.failed > 0) {
        toast.warning(
          `Generated ${result.generated} graphics or images. ${result.failed} failed.`,
        );
      } else {
        toast.success(
          `Visual generation completed. ${result.generated} new assets generated.`,
        );
      }

      onProjectUpdated();
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Visual generation failed.",
      );
    } finally {
      setGeneratingAll(false);
    }
  };

  const handleRegenerate = async (shotId: string) => {
    setBusyShot(shotId);

    try {
      await visualService.regenerateShot(project.id, shotId);
      await loadWorkspace();
      onProjectUpdated();
      toast.success("New visual graphic generated.");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Could not generate graphic.",
      );
    } finally {
      setBusyShot(null);
    }
  };

  const handleSelect = async (asset: VisualAsset) => {
    try {
      await visualService.selectAsset(project.id, asset.id);
      await loadWorkspace();
      onProjectUpdated();
      toast.success("Visual selected.");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Could not select visual.",
      );
    }
  };

  const handleApprove = async () => {
    setApproving(true);

    try {
      await visualService.approve(project.id);
      await loadWorkspace();
      onProjectUpdated();
      toast.success("Stage 7 approved. Visual assets were optional.");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Visual approval failed.",
      );
    } finally {
      setApproving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[260px] items-center justify-center text-slate-400">
        <LoaderCircle className="mr-2 h-5 w-5 animate-spin" />
        Loading visual production workspace...
      </div>
    );
  }

  if (!workspace?.storyboard_approved) {
    return (
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6">
        <div className="flex items-center gap-3 text-amber-300">
          <ImagePlus className="h-6 w-6" />
          <h3 className="font-semibold">Storyboard approval required</h3>
        </div>
        <p className="mt-2 text-sm text-slate-400">
          Complete and approve Stage 6 Storyboarding before continuing.
        </p>
      </div>
    );
  }

  const provider = workspace.provider;

  return (
    <div className="space-y-6 text-slate-100">
      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-400" />
              <h2 className="text-lg font-semibold">
                Visual design and motion graphics
              </h2>
            </div>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Create educational graphics for your storyboard. EduMotion can
              generate vector graphics locally without an external image API.
              You can also continue without any images or graphics.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadWorkspace()}
              disabled={generatingAll}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => void handleGenerateAll()}
              disabled={generatingAll}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generatingAll ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <WandSparkles className="h-4 w-4" />
              )}
              {generatingAll
                ? "Generating graphics..."
                : "Generate graphics"}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-black/20 p-4">
            <p className="text-xs text-slate-500">Storyboard shots</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {workspace.total_shots}
            </p>
          </div>

          <div className="rounded-xl bg-black/20 p-4">
            <p className="text-xs text-slate-500">Selected visuals</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {workspace.completed_shots}
            </p>
          </div>

          <div className="rounded-xl bg-black/20 p-4">
            <p className="text-xs text-slate-500">Image provider</p>
            <p className="mt-1 text-sm font-semibold capitalize">
              {provider.provider || "Not configured"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {provider.available
                ? "Available"
                : "Not required for local graphics"}
            </p>
          </div>
        </div>

        {!provider.available && (
          <div className="mt-4 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 text-sm text-violet-200">
            <strong>No API key needed.</strong> EduMotion Studio can create
            local SVG graphics automatically. You can also skip visual assets
            and continue to the next production stage.
          </div>
        )}
      </section>

      <div className="space-y-5">
        {workspace.shots.map((shot) => (
          <section
            key={shot.shot_id}
            className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-violet-500/15 px-2 py-1 text-xs font-semibold text-violet-300">
                    Shot {shot.shot_number}
                  </span>

                  {shot.duration_seconds != null && (
                    <span className="text-xs text-slate-500">
                      {shot.duration_seconds}s
                    </span>
                  )}

                  {shot.selected_asset_id && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Visual selected
                    </span>
                  )}
                </div>

                <p className="mt-2 max-w-3xl text-sm text-slate-300">
                  {shot.visual_prompt}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void handleRegenerate(shot.shot_id)}
                disabled={busyShot === shot.shot_id}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5 disabled:opacity-40"
              >
                {busyShot === shot.shot_id ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Generate graphic
              </button>
            </div>

            {shot.assets.length === 0 ? (
              <div className="flex min-h-[140px] flex-col items-center justify-center gap-2 p-6 text-center text-slate-500">
                <ImagePlus className="h-8 w-8" />
                <p className="text-sm">No visual asset generated.</p>
                <p className="text-xs">
                  This is optional. You can continue without an image.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {shot.assets.map((asset) => {
                  const selected = asset.id === shot.selected_asset_id;
                  const imageUrl = imageUrls[asset.id];

                  return (
                    <div
                      key={asset.id}
                      className={`overflow-hidden rounded-xl border ${
                        selected
                          ? "border-emerald-400/70 bg-emerald-500/5"
                          : "border-white/10 bg-black/20"
                      }`}
                    >
                      <div className="relative flex aspect-video items-center justify-center bg-black/30">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={`Visual for shot ${shot.shot_number}`}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="text-xs text-slate-500">
                            Preview unavailable
                          </div>
                        )}

                        {selected && (
                          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-white">
                            <Check className="h-3 w-3" />
                            Selected
                          </span>
                        )}
                      </div>

                      <div className="space-y-3 p-3">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="capitalize">
                            {asset.source || asset.provider || "Visual"}
                          </span>
                          <span>
                            {asset.width && asset.height
                              ? `${asset.width} × ${asset.height}`
                              : ""}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleSelect(asset)}
                          disabled={selected}
                          className={`w-full rounded-lg px-3 py-2 text-xs font-semibold ${
                            selected
                              ? "cursor-default bg-emerald-500/10 text-emerald-300"
                              : "bg-white/10 text-white hover:bg-white/15"
                          }`}
                        >
                          {selected ? "Selected for this shot" : "Select visual"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold">Approve visual production</h3>
          <p className="mt-1 text-sm text-slate-400">
            Visual assets are optional. You can approve this stage with
            graphics, images, or no visual assets at all.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {workspace.completed_shots} of {workspace.total_shots} shots have
            selected visuals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleApprove()}
          disabled={!workspace.ready_for_approval || approving}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {approving ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {workspace.visuals_approved
            ? "Visuals approved"
            : "Approve and continue"}
        </button>
      </section>
    </div>
  );
}
