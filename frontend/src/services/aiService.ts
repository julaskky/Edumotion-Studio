
import axios from "axios";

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

export interface TopicAnalysisRequest {
  topic: string;
  subject?: string | null;
  target_audience?: string | null;
  target_duration_minutes: number;
  video_style: string;
}

export interface TopicAnalysis {
  title: string;
  subject: string;
  subtopic: string;
  educational_level: string;
  target_audience: string;
  complexity: string;
  key_concepts: string[];
  learning_objectives: string[];
  suggested_structure: string[];
  research_questions: string[];
  scope: string;
  notes: string[];
}

export interface ResearchPlanRequest {
  topic: string;
  subject?: string | null;
  target_audience?: string | null;
  educational_level?: string | null;
  target_duration_minutes: number;
}

export interface ResearchPlan {
  topic: string;
  research_questions: string[];
  methodology: string[];
  data_requirements: string[];
  analysis_strategy: string[];
  validation_strategy: string[];
  expected_outputs: string[];
  risks_and_limitations: string[];
}

export const aiService = {
  async analyzeTopic(payload: TopicAnalysisRequest): Promise<TopicAnalysis> {
    const response = await client.post<TopicAnalysis>(
      "/ai/analyze-topic",
      payload,
    );

    return response.data;
  },

  async createResearchPlan(
    payload: ResearchPlanRequest,
  ): Promise<ResearchPlan> {
    const response = await client.post<ResearchPlan>(
      "/ai/research-plan",
      payload,
    );

    return response.data;
  },
};
