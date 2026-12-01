
import axios from "axios";
import type { VideoScript } from "./projectService";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

const client = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("edumotion_access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface ScriptResponse {
  project_id: number;
  script: VideoScript;
  script_version: number;
  script_approved: boolean;
}

export const scriptService = {
  async generate(projectId: number): Promise<ScriptResponse> {
    const response = await client.post<ScriptResponse>(
      `/scripts/projects/${projectId}/generate`,
    );
    return response.data;
  },

  async save(
    projectId: number,
    script: VideoScript,
  ): Promise<ScriptResponse> {
    const response = await client.patch<ScriptResponse>(
      `/scripts/projects/${projectId}`,
      { script },
    );
    return response.data;
  },

  async regenerateScene(
    projectId: number,
    sceneId: string,
    instructions?: string,
  ): Promise<ScriptResponse> {
    const response = await client.post<ScriptResponse>(
      `/scripts/projects/${projectId}/scenes/${encodeURIComponent(sceneId)}/regenerate`,
      { instructions: instructions || null },
    );
    return response.data;
  },

  async approve(projectId: number): Promise<ScriptResponse> {
    const response = await client.post<ScriptResponse>(
      `/scripts/projects/${projectId}/approve`,
    );
    return response.data;
  },
};
