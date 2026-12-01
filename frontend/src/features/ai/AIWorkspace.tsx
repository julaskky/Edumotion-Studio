
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  FileText,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";

import { aiService } from "../../services/aiService";
import type {
  TopicAnalysis,
  ResearchPlan,
} from "../../services/aiService";

import {
  projectService,
  type Project,
} from "../../services/projectService";

interface AIWorkspaceProps {
  project: Project;
  onProjectUpdated?: (project: Project) => void;
}

type AIData = Record<string, unknown>;

interface FieldDefinition {
  key: string;
  label: string;
  description?: string;
  multiline?: boolean;
}

const ANALYSIS_FIELDS: FieldDefinition[] = [
  { key: "title", label: "Refined educational title" },
  { key: "subject", label: "Subject" },
  { key: "subtopic", label: "Subtopic" },
  { key: "educational_level", label: "Educational level" },
  { key: "target_audience", label: "Target audience" },
  { key: "complexity", label: "Complexity" },
  {
    key: "key_concepts",
    label: "Key concepts",
    description: "Enter one concept per line.",
    multiline: true,
  },
  {
    key: "learning_objectives",
    label: "Learning objectives",
    description: "Enter one learning objective per line.",
    multiline: true,
  },
  {
    key: "suggested_structure",
    label: "Suggested lesson structure",
    description: "Enter one section per line.",
    multiline: true,
  },
  {
    key: "research_questions",
    label: "Research questions",
    description: "Enter one question per line.",
    multiline: true,
  },
  { key: "scope", label: "Topic scope", multiline: true },
  {
    key: "notes",
    label: "Additional notes",
    multiline: true,
  },
];

const RESEARCH_FIELDS: FieldDefinition[] = [
  {
    key: "research_questions",
    label: "Research questions",
    description: "Enter one question per line.",
    multiline: true,
  },
  {
    key: "methodology",
    label: "Research methodology",
    description: "Enter one methodology item per line.",
    multiline: true,
  },
  {
    key: "data_requirements",
    label: "Data requirements",
    description: "Enter one requirement per line.",
    multiline: true,
  },
  {
    key: "analysis_strategy",
    label: "Analysis strategy",
    description: "Enter one strategy per line.",
    multiline: true,
  },
  {
    key: "validation_strategy",
    label: "Validation strategy",
    description: "Enter one validation method per line.",
    multiline: true,
  },
  {
    key: "expected_outputs",
    label: "Expected outputs",
    description: "Enter one expected output per line.",
    multiline: true,
  },
  {
    key: "risks_and_limitations",
    label: "Risks and limitations",
    description: "Enter one risk or limitation per line.",
    multiline: true,
  },
];

function toAIData<T extends object>(value: T): AIData {
  return Object.assign({}, value) as AIData;
}

function toDisplayValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(String).join("\n");
  }

  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function toStoredValue(
  value: string,
  multiline: boolean,
): string | string[] {
  if (!multiline) {
    return value.trim();
  }

  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function hasContent(data: AIData | null): boolean {
  if (!data) return false;

  return Object.values(data).some((value) => {
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "string") return value.trim().length > 0;
    if (value && typeof value === "object") {
      return Object.keys(value).length > 0;
    }
    return value !== null && value !== undefined;
  });
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#111827] p-5">
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        {description && (
          <p className="mt-1 text-xs leading-5 text-gray-400">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

function StatusLabel({
  complete,
  label,
}: {
  complete: boolean;
  label: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
        complete
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
          : "border-white/10 bg-white/5 text-gray-400"
      }`}
    >
      {complete ? <CheckCircle2 size={13} /> : <Circle size={13} />}
      {label}
    </span>
  );
}

function ProgressStep({
  number,
  title,
  description,
  status,
}: {
  number: number;
  title: string;
  description: string;
  status: "complete" | "active" | "locked";
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          status === "complete"
            ? "bg-emerald-500/15 text-emerald-400"
            : status === "active"
              ? "bg-indigo-500/20 text-indigo-300"
              : "bg-white/5 text-gray-500"
        }`}
      >
        {status === "complete" ? <Check size={15} /> : number}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-medium ${
            status === "locked" ? "text-gray-500" : "text-white"
          }`}
        >
          {title}
        </p>
        <p className="mt-1 text-xs leading-5 text-gray-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function EditableFields({
  fields,
  data,
  disabled,
  onChange,
}: {
  fields: FieldDefinition[];
  data: AIData;
  disabled?: boolean;
  onChange: (key: string, value: string, multiline: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {fields.map((field) => {
        const value = toDisplayValue(data[field.key]);

        return (
          <div
            key={field.key}
            className={field.multiline ? "lg:col-span-2" : ""}
          >
            <label
              htmlFor={field.key}
              className="mb-2 block text-xs font-medium text-gray-300"
            >
              {field.label}
            </label>

            {field.multiline ? (
              <textarea
                id={field.key}
                value={value}
                disabled={disabled}
                onChange={(event) =>
                  onChange(field.key, event.target.value, true)
                }
                rows={4}
                placeholder={`Enter ${field.label.toLowerCase()}...`}
                className="w-full resize-y rounded-lg border border-white/10 bg-[#0b1220] px-3 py-2.5 text-sm leading-6 text-gray-200 outline-none transition placeholder:text-gray-600 focus:border-indigo-500/60 disabled:cursor-not-allowed disabled:opacity-50"
              />
            ) : (
              <input
                id={field.key}
                type="text"
                value={value}
                disabled={disabled}
                onChange={(event) =>
                  onChange(field.key, event.target.value, false)
                }
                placeholder={`Enter ${field.label.toLowerCase()}...`}
                className="w-full rounded-lg border border-white/10 bg-[#0b1220] px-3 py-2.5 text-sm text-gray-200 outline-none transition placeholder:text-gray-600 focus:border-indigo-500/60 disabled:cursor-not-allowed disabled:opacity-50"
              />
            )}

            {field.description && (
              <p className="mt-1.5 text-xs text-gray-500">
                {field.description}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function AIWorkspace({
  project,
  onProjectUpdated,
}: AIWorkspaceProps) {
  const [analysis, setAnalysis] = useState<AIData | null>(
    project.ai_analysis ? toAIData(project.ai_analysis) : null,
  );

  const [researchPlan, setResearchPlan] = useState<AIData | null>(
    project.research_plan ? toAIData(project.research_plan) : null,
  );

  const [analysisSaved, setAnalysisSaved] = useState(
    Boolean(project.ai_analysis),
  );

  const [researchSaved, setResearchSaved] = useState(
    Boolean(project.research_plan),
  );

  const [analysisApproved, setAnalysisApproved] = useState(
    project.ai_analysis_approved,
  );

  const [researchApproved, setResearchApproved] = useState(
    project.research_plan_approved,
  );

  const [analyzing, setAnalyzing] = useState(false);
  const [savingAnalysis, setSavingAnalysis] = useState(false);
  const [approvingAnalysis, setApprovingAnalysis] = useState(false);

  const [planning, setPlanning] = useState(false);
  const [savingResearch, setSavingResearch] = useState(false);
  const [approvingResearch, setApprovingResearch] = useState(false);

  const [showAnalysis, setShowAnalysis] = useState(true);
  const [showResearch, setShowResearch] = useState(true);

  useEffect(() => {
    setAnalysis(
      project.ai_analysis ? toAIData(project.ai_analysis) : null,
    );
    setResearchPlan(
      project.research_plan ? toAIData(project.research_plan) : null,
    );

    setAnalysisSaved(Boolean(project.ai_analysis));
    setResearchSaved(Boolean(project.research_plan));

    setAnalysisApproved(project.ai_analysis_approved);
    setResearchApproved(project.research_plan_approved);
  }, [project.id]);

  const topic = project.topic?.trim() ?? "";

  const analysisDirty = Boolean(analysis) && !analysisSaved;
  const researchDirty = Boolean(researchPlan) && !researchSaved;

  const canGenerateResearch =
    Boolean(analysis) &&
    analysisSaved &&
    analysisApproved &&
    !analysisDirty &&
    !analyzing &&
    !savingAnalysis &&
    !approvingAnalysis &&
    !planning;

  const workflowComplete = analysisApproved && researchApproved;

  const updateProjectState = (updatedProject: Project) => {
    onProjectUpdated?.(updatedProject);
  };

  const handleAnalysisFieldChange = (
    key: string,
    value: string,
    multiline: boolean,
  ) => {
    setAnalysis((previous) => ({
      ...(previous ?? {}),
      [key]: toStoredValue(value, multiline),
    }));

    setAnalysisSaved(false);
    setAnalysisApproved(false);

    setResearchPlan(null);
    setResearchSaved(false);
    setResearchApproved(false);
  };

  const handleResearchFieldChange = (
    key: string,
    value: string,
    multiline: boolean,
  ) => {
    setResearchPlan((previous) => ({
      ...(previous ?? {}),
      [key]: toStoredValue(value, multiline),
    }));

    setResearchSaved(false);
    setResearchApproved(false);
  };

  const handleAnalyzeTopic = async () => {
    if (!topic) {
      toast.error("This project does not have a topic.");
      return;
    }

    setAnalyzing(true);

    try {
      const result: TopicAnalysis = await aiService.analyzeTopic({
        topic,
        target_duration_minutes: 5,
        video_style: "2D animation",
      });

      setAnalysis(toAIData(result));
      setAnalysisSaved(false);
      setAnalysisApproved(false);

      setResearchPlan(null);
      setResearchSaved(false);
      setResearchApproved(false);

      toast.success("Topic analysis generated. Review it before saving.");
      setShowAnalysis(true);
    } catch (error) {
      console.error("Topic analysis failed:", error);
      toast.error(
        "Unable to analyse the topic. Check that Ollama is running.",
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveAnalysis = async () => {
    if (!analysis || !hasContent(analysis)) {
      toast.error("Generate or enter a topic analysis before saving.");
      return;
    }

    setSavingAnalysis(true);

    try {
      const updatedProject = await projectService.update(project.id, {
        ai_analysis: analysis,
        ai_analysis_approved: false,
        research_plan: null,
        research_plan_approved: false,
      });

      setAnalysisSaved(true);
      setAnalysisApproved(false);

      setResearchPlan(null);
      setResearchSaved(false);
      setResearchApproved(false);

      updateProjectState(updatedProject);

      toast.success(
        "Topic analysis saved. Approve it to unlock research planning.",
      );
    } catch (error) {
      console.error("Saving topic analysis failed:", error);
      toast.error("Could not save the topic analysis.");
    } finally {
      setSavingAnalysis(false);
    }
  };

  const handleApproveAnalysis = async () => {
    if (!analysis || !analysisSaved) {
      toast.error("Save the topic analysis before approving it.");
      return;
    }

    setApprovingAnalysis(true);

    try {
      const updatedProject = await projectService.update(project.id, {
        ai_analysis_approved: true,
      });

      setAnalysisApproved(true);
      updateProjectState(updatedProject);

      toast.success(
        "Topic analysis approved. Research planning is now unlocked.",
      );
    } catch (error) {
      console.error("Approving topic analysis failed:", error);
      toast.error("Could not approve the topic analysis.");
    } finally {
      setApprovingAnalysis(false);
    }
  };

  const handleGenerateResearch = async () => {
    if (!analysis || !analysisSaved || !analysisApproved) {
      toast.error(
        "Save and approve the topic analysis before generating the research plan.",
      );
      return;
    }

    setPlanning(true);

    try {
      const result: ResearchPlan = await aiService.createResearchPlan({
        topic,
        subject:
          typeof analysis.subject === "string" ? analysis.subject : null,
        target_audience:
          typeof analysis.target_audience === "string"
            ? analysis.target_audience
            : null,
        educational_level:
          typeof analysis.educational_level === "string"
            ? analysis.educational_level
            : null,
        target_duration_minutes: 5,
      });

      setResearchPlan(toAIData(result));
      setResearchSaved(false);
      setResearchApproved(false);

      toast.success("Research plan generated. Review it before saving.");
      setShowResearch(true);
    } catch (error) {
      console.error("Research plan generation failed:", error);
      toast.error("Unable to generate the research plan.");
    } finally {
      setPlanning(false);
    }
  };

  const handleSaveResearch = async () => {
    if (!researchPlan || !hasContent(researchPlan)) {
      toast.error("Generate or enter a research plan before saving.");
      return;
    }

    if (!analysisApproved) {
      toast.error("The topic analysis must be approved first.");
      return;
    }

    setSavingResearch(true);

    try {
      const updatedProject = await projectService.update(project.id, {
        research_plan: researchPlan,
        research_plan_approved: false,
      });

      setResearchSaved(true);
      setResearchApproved(false);

      updateProjectState(updatedProject);

      toast.success(
        "Research plan saved. Approve it to complete this stage.",
      );
    } catch (error) {
      console.error("Saving research plan failed:", error);
      toast.error("Could not save the research plan.");
    } finally {
      setSavingResearch(false);
    }
  };

  const handleApproveResearch = async () => {
    if (!researchPlan || !researchSaved) {
      toast.error("Save the research plan before approving it.");
      return;
    }

    if (!analysisApproved) {
      toast.error("Approve the topic analysis first.");
      return;
    }

    setApprovingResearch(true);

    try {
      const updatedProject = await projectService.update(project.id, {
        research_plan_approved: true,
      });

      setResearchApproved(true);
      updateProjectState(updatedProject);

      toast.success("Research plan approved. Stage 3 is complete.");
    } catch (error) {
      console.error("Approving research plan failed:", error);
      toast.error("Could not approve the research plan.");
    } finally {
      setApprovingResearch(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                AI Research Workspace
              </h2>
              <p className="text-xs text-gray-500">
                Stage 3 · Topic analysis and research planning
              </p>
            </div>
          </div>

          <p className="max-w-2xl text-sm leading-6 text-gray-400">
            Use your local AI model to understand the topic, establish
            learning objectives, and prepare a structured research plan.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Llama 3.1 8B · Local AI
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
        <p className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-500">
          Current project topic
        </p>
        <p className="text-sm font-medium leading-6 text-white">
          {topic || "No topic has been specified for this project."}
        </p>
      </div>

      <Section
        title="Stage 3 workflow"
        description="Complete each step in order. Later actions remain locked until their prerequisites are completed."
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <ProgressStep
            number={1}
            title="Generate topic analysis"
            description="Ask Llama to understand and structure the educational topic."
            status={analysis ? "complete" : "active"}
          />

          <ProgressStep
            number={2}
            title="Save and approve topic analysis"
            description="Review the generated analysis, save your changes, and approve it."
            status={
              analysisApproved
                ? "complete"
                : analysis
                  ? "active"
                  : "locked"
            }
          />

          <ProgressStep
            number={3}
            title="Generate research plan"
            description="Create a research strategy using the approved topic analysis."
            status={
              researchPlan
                ? "complete"
                : analysisApproved
                  ? "active"
                  : "locked"
            }
          />

          <ProgressStep
            number={4}
            title="Save and approve research plan"
            description="Review, save, and approve the research plan to complete Stage 3."
            status={
              researchApproved
                ? "complete"
                : researchPlan
                  ? "active"
                  : "locked"
            }
          />
        </div>

        <div className="mt-5 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusLabel
              complete={analysisApproved}
              label="Topic analysis approved"
            />
            <StatusLabel
              complete={researchApproved}
              label="Research plan approved"
            />
          </div>
        </div>

        {workflowComplete && (
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-400"
            />
            <div>
              <p className="text-sm font-medium text-emerald-300">
                Stage 3 completed
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-400">
                The topic analysis and research plan have both been approved.
              </p>
            </div>
          </div>
        )}
      </Section>

      <Section
        title="1. Topic analysis"
        description="Generate an AI-assisted analysis of the project topic. Review and edit the result before saving and approving it."
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusLabel
              complete={analysisSaved}
              label={analysisSaved ? "Saved" : "Not saved"}
            />
            <StatusLabel
              complete={analysisApproved}
              label={analysisApproved ? "Approved" : "Not approved"}
            />
            {analysisDirty && (
              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
                Unsaved changes
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAnalyzeTopic}
            disabled={
              !topic ||
              analyzing ||
              savingAnalysis ||
              approvingAnalysis
            }
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {analyzing ? (
              <Loader2 size={15} className="animate-spin" />
            ) : analysis ? (
              <RefreshCw size={15} />
            ) : (
              <WandSparkles size={15} />
            )}
            {analyzing
              ? "Analysing topic..."
              : analysis
                ? "Regenerate analysis"
                : "Analyse topic with Llama"}
          </button>
        </div>

        {!analysis && (
          <div className="rounded-lg border border-dashed border-white/10 bg-[#0b1220] px-5 py-10 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300">
              <FileText size={21} />
            </div>
            <p className="text-sm font-medium text-gray-200">
              Topic analysis has not been generated
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-gray-500">
              Select Analyse topic with Llama to generate the initial
              analysis. You can then review and edit the results.
            </p>
          </div>
        )}

        {analysis && (
          <>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs text-gray-500">
                Review and edit the AI-generated fields below.
              </p>

              <button
                type="button"
                onClick={() => setShowAnalysis((previous) => !previous)}
                className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white"
              >
                {showAnalysis ? "Collapse" : "Expand"}
                {showAnalysis ? (
                  <ChevronUp size={14} />
                ) : (
                  <ChevronDown size={14} />
                )}
              </button>
            </div>

            {showAnalysis && (
              <EditableFields
                fields={ANALYSIS_FIELDS}
                data={analysis}
                onChange={handleAnalysisFieldChange}
              />
            )}

            <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs leading-5 text-gray-500">
                {analysisApproved
                  ? "This analysis has been approved."
                  : analysisSaved
                    ? "The analysis is saved. You can now approve it."
                    : "Save your analysis before approving it."}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveAnalysis}
                  disabled={
                    savingAnalysis ||
                    analyzing ||
                    !analysis ||
                    (analysisSaved && !analysisDirty)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-gray-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingAnalysis ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  {savingAnalysis ? "Saving..." : "Save analysis"}
                </button>

                <button
                  type="button"
                  onClick={handleApproveAnalysis}
                  disabled={
                    !analysisSaved ||
                    analysisDirty ||
                    analysisApproved ||
                    savingAnalysis ||
                    approvingAnalysis ||
                    analyzing
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {approvingAnalysis ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <ClipboardCheck size={15} />
                  )}
                  {approvingAnalysis ? "Approving..." : "Approve analysis"}
                </button>
              </div>
            </div>
          </>
        )}
      </Section>

      <Section
        title="2. Research planning"
        description="Generate a structured research plan based on the approved topic analysis."
      >
        {!analysisApproved && (
          <div className="mb-5 flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
            <Lock size={17} className="mt-0.5 shrink-0 text-amber-400" />
            <div>
              <p className="text-sm font-medium text-amber-300">
                Research planning is locked
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-400">
                Complete and approve the topic analysis before generating the
                research plan.
              </p>
            </div>
          </div>
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusLabel
              complete={researchSaved}
              label={researchSaved ? "Saved" : "Not saved"}
            />
            <StatusLabel
              complete={researchApproved}
              label={researchApproved ? "Approved" : "Not approved"}
            />
            {researchDirty && (
              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
                Unsaved changes
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleGenerateResearch}
            disabled={!canGenerateResearch}
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {planning ? (
              <Loader2 size={15} className="animate-spin" />
            ) : researchPlan ? (
              <RefreshCw size={15} />
            ) : (
              <WandSparkles size={15} />
            )}
            {planning
              ? "Generating research plan..."
              : researchPlan
                ? "Regenerate research plan"
                : "Generate research plan"}
          </button>
        </div>

        {researchPlan && (
          <>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs text-gray-500">
                Review and edit the generated research strategy.
              </p>

              <button
                type="button"
                onClick={() => setShowResearch((previous) => !previous)}
                className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white"
              >
                {showResearch ? "Collapse" : "Expand"}
                {showResearch ? (
                  <ChevronUp size={14} />
                ) : (
                  <ChevronDown size={14} />
                )}
              </button>
            </div>

            {showResearch && (
              <EditableFields
                fields={RESEARCH_FIELDS}
                data={researchPlan}
                disabled={!analysisApproved}
                onChange={handleResearchFieldChange}
              />
            )}

            <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs leading-5 text-gray-500">
                {researchApproved
                  ? "The research plan has been approved."
                  : researchSaved
                    ? "The research plan is saved. You can now approve it."
                    : "Save your research plan before approving it."}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveResearch}
                  disabled={
                    savingResearch ||
                    planning ||
                    !researchPlan ||
                    !analysisApproved ||
                    (researchSaved && !researchDirty)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-gray-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingResearch ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  {savingResearch ? "Saving..." : "Save research plan"}
                </button>

                <button
                  type="button"
                  onClick={handleApproveResearch}
                  disabled={
                    !researchSaved ||
                    researchDirty ||
                    researchApproved ||
                    !analysisApproved ||
                    savingResearch ||
                    approvingResearch ||
                    planning
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {approvingResearch ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <ClipboardCheck size={15} />
                  )}
                  {approvingResearch
                    ? "Approving..."
                    : "Approve research plan"}
                </button>
              </div>
            </div>
          </>
        )}

        {!researchPlan && (
          <div className="rounded-lg border border-dashed border-white/10 bg-[#0b1220] px-5 py-10 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300">
              {analysisApproved ? <FileText size={21} /> : <Lock size={20} />}
            </div>

            <p className="text-sm font-medium text-gray-200">
              {analysisApproved
                ? "Research plan has not been generated"
                : "Research plan unavailable"}
            </p>

            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-gray-500">
              {analysisApproved
                ? "Generate the research plan to define the methodology, data requirements, analysis strategy, validation approach, and expected outputs."
                : "Approve the topic analysis above to unlock research planning."}
            </p>
          </div>
        )}
      </Section>

      {workflowComplete && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <CheckCircle2
            size={20}
            className="mt-0.5 shrink-0 text-emerald-400"
          />
          <div>
            <h3 className="text-sm font-semibold text-emerald-300">
              Stage 3 is complete
            </h3>
            <p className="mt-1 text-xs leading-5 text-gray-400">
              Both AI outputs have been saved and approved. The project is
              ready for the next production stage.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-lg border border-white/5 bg-white/[0.02] p-3">
        <AlertCircle size={15} className="mt-0.5 shrink-0 text-gray-500" />
        <p className="text-xs leading-5 text-gray-500">
          AI-generated content should be reviewed for accuracy and suitability
          before approval. Regenerating or editing the topic analysis resets
          its approval and invalidates the existing research plan.
        </p>
      </div>
    </div>
  );
}
