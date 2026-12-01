
import axios from "axios";

import type { VideoStoryboard } from "./storyboardTypes";

export type {
  StoryboardScene,
  StoryboardShot,
  VideoStoryboard,
} from "./storyboardTypes";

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

export interface StoryboardResponse {
  project_id: number;
  storyboard: VideoStoryboard;
  storyboard_version: number;
  storyboard_approved: boolean;
}

export const storyboardService = {
  async generate(projectId: number): Promise<StoryboardResponse> {
    const response = await client.post<StoryboardResponse>(
      `/storyboards/projects/${projectId}/generate`,
    );

    return response.data;
  },

  async save(
    projectId: number,
    storyboard: VideoStoryboard,
  ): Promise<StoryboardResponse> {
    const response = await client.patch<StoryboardResponse>(
      `/storyboards/projects/${projectId}`,
      { storyboard },
    );

    return response.data;
  },

  async approve(projectId: number): Promise<StoryboardResponse> {
    const response = await client.post<StoryboardResponse>(
      `/storyboards/projects/${projectId}/approve`,
    );

    return response.data;
  },
};
