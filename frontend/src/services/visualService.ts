
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("edumotion_access_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export interface VisualAsset {
  id: number;
  project_id: number;
  asset_type: string;
  filename: string;
  mime_type: string | null;
  file_size: number | null;
  created_at: string | null;
  shot_id: string;
  shot_number: number | string;
  scene_id: string | null;
  provider: string | null;
  source: string | null;
  prompt: string | null;
  width: number | null;
  height: number | null;
  selected: boolean;
  url: string;
}

export interface VisualShot {
  shot_id: string;
  shot_number: number | string;
  scene_id: string | null;
  visual_prompt: string;
  composition?: string | null;
  camera_direction?: string | null;
  animation_direction?: string | null;
  on_screen_text?: string | null;
  narration_focus?: string | null;
  duration_seconds?: number | null;
  selected_asset_id: number | null;
  assets: VisualAsset[];
}

export interface VisualWorkspace {
  project_id: number;
  storyboard_approved: boolean;
  visuals_approved: boolean;
  visuals_version: number;
  total_shots: number;
  completed_shots: number;
  ready_for_approval: boolean;
  provider: {
    provider: string;
    available: boolean;
    providers: Record<string, boolean>;
  };
  shots: VisualShot[];
}

export interface GenerateVisualsResult {
  project_id: number;
  total_shots: number;
  generated: number;
  skipped: number;
  failed: number;
  results: Array<{
    shot_id: string;
    status: "generated" | "skipped" | "failed";
    reason?: string;
    error?: string;
    asset?: VisualAsset;
  }>;
}

export const visualService = {
  async getWorkspace(projectId: number): Promise<VisualWorkspace> {
    const response = await api.get(`/visuals/projects/${projectId}`);
    return response.data;
  },

  async generateAll(
    projectId: number,
    force = false,
  ): Promise<GenerateVisualsResult> {
    const response = await api.post(
      `/visuals/projects/${projectId}/generate`,
      null,
      { params: { force } },
    );
    return response.data;
  },

  async regenerateShot(
    projectId: number,
    shotId: string,
  ): Promise<VisualAsset> {
    const response = await api.post(
      `/visuals/projects/${projectId}/shots/${encodeURIComponent(shotId)}/generate`,
    );
    return response.data;
  },

  async uploadShot(
    projectId: number,
    shotId: string,
    file: File,
  ): Promise<VisualAsset> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post(
      `/visuals/projects/${projectId}/shots/${encodeURIComponent(shotId)}/upload`,
      formData,
    );

    return response.data;
  },

  async selectAsset(
    projectId: number,
    assetId: number,
  ): Promise<VisualAsset> {
    const response = await api.post(
      `/visuals/projects/${projectId}/assets/${assetId}/select`,
    );
    return response.data;
  },

  async approve(projectId: number) {
    const response = await api.post(
      `/visuals/projects/${projectId}/approve`,
    );
    return response.data;
  },

  async getImage(asset: VisualAsset): Promise<string> {
    const response = await api.get(asset.url, {
      responseType: "blob",
    });

    return URL.createObjectURL(response.data);
  },
};
