
import axios from "axios";

import type {
  ResearchEvidence,
  ResearchReport,
  ResearchSource,
} from "./researchService";

import type { VideoStoryboard } from "./storyboardTypes";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

const client = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("edumotion_access_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export interface ScriptScene {
  id: string;
  order: number;
  title: string;
  purpose: string;
  narration: string;
  visual_direction: string;
  animation_direction: string;
  on_screen_text: string[];
  duration_seconds: number;
  transition: string;
}

export interface VideoScript {
  title: string;
  introduction: string;
  learning_objectives: string[];
  estimated_duration_minutes: number;
  scenes: ScriptScene[];
  conclusion: string;
  references: Record<string, unknown>[];
}

export interface Project {
  id: number;
  owner_id: number;
  title: string;
  topic: string;
  description: string | null;
  subject: string | null;
  target_audience: string | null;
  video_style: string;
  target_duration_minutes: number;
  status: string;
  created_at: string;
  updated_at: string;

  // Stage 3: AI topic understanding
  ai_analysis: Record<string, unknown> | null;
  research_plan: Record<string, unknown> | null;
  ai_analysis_approved: boolean;
  research_plan_approved: boolean;

  // Stage 4: Research
  research_sources: ResearchSource[] | null;
  research_evidence: ResearchEvidence[] | null;
  research_report: ResearchReport | null;
  research_approved: boolean;

  // Stage 5: Scriptwriting
  script: VideoScript | null;
  script_approved: boolean;
  script_version: number;

  // Stage 6: Storyboarding
  storyboard: VideoStoryboard | null;
  storyboard_approved: boolean;
  storyboard_version: number;

  // Stage 7: Visual production
  visuals_approved: boolean;
  visuals_version: number;
}

export interface ProjectCreate {
  title: string;
  topic: string;
  description?: string;
  subject?: string;
  target_audience?: string;
  video_style: string;
  target_duration_minutes: number;
}

export type ProjectUpdate = Partial<ProjectCreate> & {
  ai_analysis?: Record<string, unknown> | null;
  research_plan?: Record<string, unknown> | null;
  ai_analysis_approved?: boolean;
  research_plan_approved?: boolean;

  research_sources?: ResearchSource[] | null;
  research_evidence?: ResearchEvidence[] | null;
  research_report?: ResearchReport | null;
  research_approved?: boolean;

  script?: VideoScript | null;
  script_approved?: boolean;
  script_version?: number;

  storyboard?: VideoStoryboard | null;
  storyboard_approved?: boolean;
  storyboard_version?: number;

  visuals_approved?: boolean;
  visuals_version?: number;
};

export const projectService = {
  async list(): Promise<Project[]> {
    const response = await client.get<Project[]>("/projects");
    return response.data;
  },

  async get(projectId: number): Promise<Project> {
    const response = await client.get<Project>(`/projects/${projectId}`);
    return response.data;
  },

  async create(payload: ProjectCreate): Promise<Project> {
    const response = await client.post<Project>("/projects", payload);
    return response.data;
  },

  async update(
    projectId: number,
    payload: ProjectUpdate,
  ): Promise<Project> {
    const response = await client.patch<Project>(
      `/projects/${projectId}`,
      payload,
    );

    return response.data;
  },

  async archive(projectId: number): Promise<void> {
    await client.delete(`/projects/${projectId}`);
  },
};
