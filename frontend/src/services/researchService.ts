import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:8000/api/v1";

const client = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(
    "edumotion_access_token",
  );

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export interface ResearchSource {
  id: string;
  provider: string;
  title: string;
  authors: string[];
  publication_date?: string | null;
  journal?: string | null;
  doi?: string | null;
  url?: string | null;
  abstract?: string | null;
  source_type: string;
  relevance?: string | null;
}

export interface ResearchEvidence {
  id: string;
  source_id: string;
  evidence_type: string;
  statement: string;
  basis: string;
  confidence: string;
}

export interface ResearchSection {
  heading: string;
  content: string;
  source_ids: string[];
}

export interface ResearchReport {
  title: string;
  executive_summary: string;
  sections: ResearchSection[];
  key_findings: string[];
  evidence_gaps: string[];
  limitations: string[];
  references: string[];
}

export interface DiscoverSourcesResponse {
  sources: ResearchSource[];
}

export interface SynthesizeResearchResponse {
  report: ResearchReport;
  evidence: ResearchEvidence[];
}

export const researchService = {
  async discoverSources(
    projectId: number,
    query?: string,
  ): Promise<DiscoverSourcesResponse> {
    const response =
      await client.post<DiscoverSourcesResponse>(
        "/research/discover-sources",
        {
          project_id: projectId,
          query: query?.trim() || null,
          limit: 8,
        },
      );

    return response.data;
  },

  async synthesize(
    projectId: number,
    sourceIds: string[],
  ): Promise<SynthesizeResearchResponse> {
    const response =
      await client.post<SynthesizeResearchResponse>(
        "/research/synthesize",
        {
          project_id: projectId,
          source_ids: sourceIds,
        },
      );

    return response.data;
  },
};