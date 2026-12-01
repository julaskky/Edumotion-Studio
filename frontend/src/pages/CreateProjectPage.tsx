import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Clapperboard,
  Clock3,
  Film,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  projectService,
  type ProjectCreate,
} from "../services/projectService";

const styles = [
  { value: "documentary", label: "Documentary", description: "Narrative-led educational films" },
  { value: "cinematic", label: "Cinematic", description: "Atmospheric, cinematic storytelling" },
  { value: "animated", label: "Animated", description: "Illustrated and motion-led scenes" },
  { value: "whiteboard", label: "Whiteboard", description: "Step-by-step visual explanations" },
  { value: "3d", label: "3D animation", description: "Three-dimensional visual experiences" },
  { value: "minimalist", label: "Minimalist", description: "Clean and focused visual design" },
];

export default function CreateProjectPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState<ProjectCreate>({
    title: "",
    topic: "",
    description: "",
    subject: "",
    target_audience: "General audience",
    video_style: "documentary",
    target_duration_minutes: 10,
  });

  const [loading, setLoading] = useState(false);

  const change = (field: keyof ProjectCreate, value: string | number) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (form.title.trim().length < 3 || form.topic.trim().length < 3) {
      toast.error("Please provide a project title and topic.");
      return;
    }

    setLoading(true);

    try {
      const project = await projectService.create({
        ...form,
        title: form.title.trim(),
        topic: form.topic.trim(),
        description: form.description?.trim() || undefined,
        subject: form.subject?.trim() || undefined,
        target_audience: form.target_audience?.trim() || undefined,
      });

      toast.success("Your project has been created.");
      navigate(`/projects/${project.id}`, { replace: true });
    } catch (error: any) {
      toast.error(
        error.response?.data?.detail || "Unable to create your project.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090b10] px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-white"
        >
          <ArrowLeft size={16} /> Back to projects
        </Link>

        <div className="mb-9 mt-9">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-violet-300">
            <Sparkles size={14} /> New creative project
          </div>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            Start with an <span className="gradient-text">idea.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
            Tell EduMotion what you want to teach or explore. These details
            establish the foundation for your research, script and storyboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">
          <section className="rounded-2xl border border-white/[.07] bg-[#10131b] p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-violet-400/10 p-2.5 text-violet-300">
                <Clapperboard size={19} />
              </div>
              <div>
                <h2 className="font-display font-semibold">Project details</h2>
                <p className="mt-1 text-xs text-slate-500">Define the subject of your video.</p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-slate-300">Project title *</label>
                <input
                  className="input-field"
                  placeholder="e.g. Understanding the Human Brain"
                  value={form.title}
                  onChange={(e) => change("title", e.target.value)}
                  minLength={3}
                  maxLength={200}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">What is your video about? *</label>
                <textarea
                  className="input-field min-h-32 resize-y py-3"
                  placeholder="Describe the topic you want to explore. Include the important concepts, questions or learning outcomes you want the video to cover."
                  value={form.topic}
                  onChange={(e) => change("topic", e.target.value)}
                  minLength={3}
                  maxLength={1000}
                  required
                />
                <p className="mt-2 text-right text-[10px] text-slate-600">
                  {form.topic.length}/1000
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">Additional instructions</label>
                <textarea
                  className="input-field min-h-24 resize-y py-3"
                  placeholder="Optional: learning objectives, important points, preferred references or specific instructions."
                  value={form.description || ""}
                  onChange={(e) => change("description", e.target.value)}
                  maxLength={5000}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[.07] bg-[#10131b] p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300">
                <GraduationCap size={19} />
              </div>
              <div>
                <h2 className="font-display font-semibold">Audience and subject</h2>
                <p className="mt-1 text-xs text-slate-500">Set the educational context.</p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-slate-300">Subject area</label>
                <input
                  className="input-field"
                  placeholder="e.g. Biology, History, Computing"
                  value={form.subject || ""}
                  onChange={(e) => change("subject", e.target.value)}
                  maxLength={150}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">Target audience</label>
                <select
                  className="input-field"
                  value={form.target_audience || ""}
                  onChange={(e) => change("target_audience", e.target.value)}
                >
                  <option>General audience</option>
                  <option>Primary school students</option>
                  <option>Secondary school students</option>
                  <option>Undergraduate students</option>
                  <option>Postgraduate students</option>
                  <option>Researchers and professionals</option>
                  <option>Children</option>
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[.07] bg-[#10131b] p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-amber-400/10 p-2.5 text-amber-300">
                <Film size={19} />
              </div>
              <div>
                <h2 className="font-display font-semibold">Production preferences</h2>
                <p className="mt-1 text-xs text-slate-500">Choose your initial creative direction.</p>
              </div>
            </div>

            <label className="mb-3 block text-sm text-slate-300">Visual style</label>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {styles.map((style) => (
                <button
                  key={style.value}
                  type="button"
                  onClick={() => change("video_style", style.value)}
                  className={`rounded-xl border p-4 text-left transition ${
                    form.video_style === style.value
                      ? "border-violet-400/50 bg-violet-400/[.09]"
                      : "border-white/[.07] bg-white/[.015] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-200">{style.label}</span>
                    <span className={`h-3 w-3 rounded-full border ${form.video_style === style.value ? "border-violet-300 bg-violet-300" : "border-slate-600"}`} />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">{style.description}</p>
                </button>
              ))}
            </div>

            <div className="mt-7 max-w-sm">
              <label className="mb-2 flex items-center gap-2 text-sm text-slate-300">
                <Clock3 size={15} /> Target video duration
              </label>
              <select
                className="input-field"
                value={form.target_duration_minutes}
                onChange={(e) => change("target_duration_minutes", Number(e.target.value))}
              >
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
          </section>

          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Link
              to="/projects"
              className="rounded-xl border border-white/10 px-6 py-3.5 text-center text-sm text-slate-300 transition hover:bg-white/[.04]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="gradient-button rounded-xl px-7 py-3.5 text-sm font-semibold disabled:opacity-60"
            >
              {loading ? "Creating project..." : "Create project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
