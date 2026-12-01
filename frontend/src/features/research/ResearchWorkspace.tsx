import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  LoaderCircle,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import {
  projectService,
  type Project,
} from "../../services/projectService";

import {
  researchService,
  type ResearchReport,
  type ResearchSource,
} from "../../services/researchService";

interface Props {
  project: Project;
  onProjectUpdated?: (project: Project) => void;
}

export default function ResearchWorkspace({
  project,
  onProjectUpdated,
}: Props) {
  const [sources, setSources] = useState<ResearchSource[]>(
    project.research_sources || [],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(
    (project.research_sources || []).map(
      (source) => source.id,
    ),
  );

  const [report, setReport] =
    useState<ResearchReport | null>(
      project.research_report || null,
    );

  const [query, setQuery] = useState(project.topic);

  const [discovering, setDiscovering] =
    useState(false);

  const [synthesizing, setSynthesizing] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [approving, setApproving] =
    useState(false);

  const stage3Ready =
    project.ai_analysis_approved &&
    project.research_plan_approved;

  const researchApproved =
    project.research_approved;

  const selectedSources = useMemo(
    () =>
      sources.filter((source) =>
        selectedIds.includes(source.id),
      ),
    [sources, selectedIds],
  );

  const discover = async () => {
    if (!stage3Ready) {
      toast.error(
        "Complete and approve Stage 3 first.",
      );
      return;
    }

    setDiscovering(true);

    try {
      const result =
        await researchService.discoverSources(
          project.id,
          query,
        );

      setSources(result.sources);
      setSelectedIds(
        result.sources.map(
          (source) => source.id,
        ),
      );

      toast.success(
        `${result.sources.length} sources discovered.`,
      );
    } catch (error) {
      console.error(error);
      toast.error(
        "Unable to discover research sources.",
      );
    } finally {
      setDiscovering(false);
    }
  };

  const toggleSource = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter(
            (sourceId) => sourceId !== id,
          )
        : [...current, id],
    );
  };

  const saveSources = async () => {
    if (!selectedSources.length) {
      toast.error(
        "Select at least one source.",
      );
      return;
    }

    setSaving(true);

    try {
      const evidence =
        selectedSources
          .filter((source) => source.abstract)
          .map((source) => ({
            id: `ev-${source.id}`,
            source_id: source.id,
            evidence_type: "abstract",
            statement:
              source.abstract || "",
            basis:
              "Source-provider abstract.",
            confidence:
              "source-reported",
          }));

      const updated =
        await projectService.update(
          project.id,
          {
            research_sources: selectedSources,
            research_evidence: evidence,
            research_report: null,
            research_approved: false,
          },
        );

      onProjectUpdated?.(updated);

      toast.success(
        "Research sources saved.",
      );
    } catch (error) {
      console.error(error);
      toast.error(
        "Could not save research sources.",
      );
    } finally {
      setSaving(false);
    }
  };

  const generateReport = async () => {
    if (!selectedSources.length) {
      toast.error(
        "Select and save research sources first.",
      );
      return;
    }

    setSynthesizing(true);

    try {
      const result =
        await researchService.synthesize(
          project.id,
          selectedIds,
        );

      setReport(result.report);

      toast.success(
        "Research brief generated.",
      );
    } catch (error) {
      console.error(error);
      toast.error(
        "Unable to generate the research brief.",
      );
    } finally {
      setSynthesizing(false);
    }
  };

  const saveReport = async () => {
    if (!report) {
      toast.error(
        "Generate a research brief first.",
      );
      return;
    }

    setSaving(true);

    try {
      const updated =
        await projectService.update(
          project.id,
          {
            research_report: report,
            research_evidence:
              project.research_evidence ||
              [],
            research_approved: false,
          },
        );

      onProjectUpdated?.(updated);

      toast.success(
        "Research brief saved.",
      );
    } catch (error) {
      console.error(error);
      toast.error(
        "Could not save the research brief.",
      );
    } finally {
      setSaving(false);
    }
  };

  const approveResearch = async () => {
    if (!report) {
      toast.error(
        "Save the research brief before approving it.",
      );
      return;
    }

    setApproving(true);

    try {
      const updated =
        await projectService.update(
          project.id,
          {
            research_approved: true,
          },
        );

      onProjectUpdated?.(updated);

      toast.success(
        "Research approved. Stage 4 is complete.",
      );
    } catch (error) {
      console.error(error);
      toast.error(
        "Could not approve the research.",
      );
    } finally {
      setApproving(false);
    }
  };

  if (!stage3Ready) {
    return (
      <section className="mt-8 rounded-2xl border border-amber-400/20 bg-amber-400/[.04] p-6">
        <div className="flex items-start gap-4">
          <ShieldCheck
            size={22}
            className="mt-1 text-amber-300"
          />

          <div>
            <h2 className="font-display text-lg font-semibold">
              Stage 4 · Research
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Complete and approve the AI topic
              analysis and research plan before
              beginning research.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-white/[.08] bg-[#10131b]">
      <div className="border-b border-white/[.07] bg-gradient-to-r from-violet-400/[.08] to-transparent p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-violet-300">
              <Search size={14} />
              Stage 4
            </div>

            <h2 className="font-display mt-2 text-2xl font-semibold">
              Research & Evidence
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Find reliable information for the
              educational video. Review the sources,
              then let Llama turn the evidence into
              a concise research brief.
            </p>
          </div>

          {researchApproved && (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[.06] px-3 py-2 text-xs font-semibold text-emerald-300">
              <CheckCircle2 size={14} />
              Approved
            </div>
          )}
        </div>
      </div>

      <div className="space-y-7 p-6">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Research query
          </label>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-400/40"
              placeholder="What should be researched?"
            />

            <button
              type="button"
              onClick={() => void discover()}
              disabled={discovering}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {discovering ? (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Search size={16} />
              )}

              Discover sources
            </button>
          </div>
        </div>

        {sources.length > 0 && (
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">
                  Sources
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Select the sources you want the
                  research brief to use.
                </p>
              </div>

              <span className="text-xs text-slate-500">
                {selectedSources.length} selected
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {sources.map((source) => {
                const selected =
                  selectedIds.includes(
                    source.id,
                  );

                return (
                  <button
                    type="button"
                    key={source.id}
                    onClick={() =>
                      toggleSource(source.id)
                    }
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-violet-400/30 bg-violet-400/[.06]"
                        : "border-white/[.07] bg-black/10 hover:border-white/15"
                    }`}
                  >
                    <div className="flex gap-3">
                      <div
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          selected
                            ? "border-violet-300 bg-violet-400 text-white"
                            : "border-white/20"
                        }`}
                      >
                        {selected && (
                          <CheckCircle2 size={13} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] uppercase tracking-wider text-violet-300">
                            {source.provider}
                          </span>

                          {source.relevance && (
                            <span className="text-[10px] text-slate-600">
                              {source.relevance}
                            </span>
                          )}
                        </div>

                        <h4 className="mt-1 text-sm font-semibold text-slate-200">
                          {source.title}
                        </h4>

                        {source.authors.length > 0 && (
                          <p className="mt-1 text-xs text-slate-500">
                            {source.authors.join(
                              ", ",
                            )}
                          </p>
                        )}

                        {source.journal && (
                          <p className="mt-1 text-xs text-slate-600">
                            {source.journal}
                            {source.publication_date
                              ? ` · ${source.publication_date}`
                              : ""}
                          </p>
                        )}

                        {source.url && (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(event) =>
                              event.stopPropagation()
                            }
                            className="mt-2 inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"
                          >
                            Open source
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void saveSources()}
                disabled={
                  saving ||
                  !selectedSources.length
                }
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.05] px-4 py-2.5 text-sm font-medium transition hover:bg-white/[.08] disabled:opacity-50"
              >
                {saving && (
                  <LoaderCircle
                    size={15}
                    className="animate-spin"
                  />
                )}

                Save selected sources
              </button>

              <button
                type="button"
                onClick={() =>
                  void generateReport()
                }
                disabled={
                  synthesizing ||
                  !selectedSources.length
                }
                className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold transition hover:bg-violet-400 disabled:opacity-50"
              >
                {synthesizing ? (
                  <LoaderCircle
                    size={15}
                    className="animate-spin"
                  />
                ) : (
                  <Sparkles size={15} />
                )}

                Generate research brief
              </button>
            </div>
          </div>
        )}

        {report && (
          <div className="rounded-2xl border border-white/[.07] bg-black/10">
            <div className="border-b border-white/[.07] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
                <FileText size={14} />
                Research brief
              </div>

              <input
                value={report.title}
                onChange={(event) =>
                  setReport({
                    ...report,
                    title: event.target.value,
                  })
                }
                className="mt-3 w-full bg-transparent text-xl font-semibold text-white outline-none"
              />
            </div>

            <div className="space-y-6 p-5">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Executive summary
                </label>

                <textarea
                  value={
                    report.executive_summary
                  }
                  onChange={(event) =>
                    setReport({
                      ...report,
                      executive_summary:
                        event.target.value,
                    })
                  }
                  rows={5}
                  className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-300 outline-none focus:border-violet-400/30"
                />
              </div>

              {report.sections.map(
                (section, index) => (
                  <div
                    key={`${section.heading}-${index}`}
                  >
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Section {index + 1}
                    </label>

                    <input
                      value={section.heading}
                      onChange={(event) => {
                        const sections = [
                          ...report.sections,
                        ];

                        sections[index] = {
                          ...sections[index],
                          heading:
                            event.target.value,
                        };

                        setReport({
                          ...report,
                          sections,
                        });
                      }}
                      className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-semibold text-white outline-none"
                    />

                    <textarea
                      value={section.content}
                      onChange={(event) => {
                        const sections = [
                          ...report.sections,
                        ];

                        sections[index] = {
                          ...sections[index],
                          content:
                            event.target.value,
                        };

                        setReport({
                          ...report,
                          sections,
                        });
                      }}
                      rows={6}
                      className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-300 outline-none"
                    />

                    {section.source_ids.length >
                      0 && (
                      <p className="mt-2 text-[11px] text-slate-600">
                        Sources:{" "}
                        {section.source_ids.join(
                          ", ",
                        )}
                      </p>
                    )}
                  </div>
                ),
              )}

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Key findings
                </label>

                <textarea
                  value={report.key_findings.join(
                    "\n",
                  )}
                  onChange={(event) =>
                    setReport({
                      ...report,
                      key_findings:
                        event.target.value
                          .split("\n")
                          .map((value) =>
                            value.trim(),
                          )
                          .filter(Boolean),
                    })
                  }
                  rows={5}
                  className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-300 outline-none"
                />
              </div>

              {report.evidence_gaps.length >
                0 && (
                <div className="rounded-xl border border-amber-400/10 bg-amber-400/[.03] p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Evidence gaps
                  </div>

                  <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-500">
                    {report.evidence_gaps.map(
                      (gap) => (
                        <li key={gap}>
                          • {gap}
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-3 border-t border-white/[.07] pt-5">
                <button
                  type="button"
                  onClick={() =>
                    void saveReport()
                  }
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.05] px-5 py-3 text-sm font-semibold hover:bg-white/[.08] disabled:opacity-50"
                >
                  {saving && (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  )}
                  Save research brief
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void approveResearch()
                  }
                  disabled={
                    approving ||
                    !report ||
                    !project.research_report
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {approving && (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  )}

                  <CheckCircle2 size={15} />
                  Approve research
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}