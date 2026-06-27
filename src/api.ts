import type {
  AihotItem,
  AnalyzeResponse,
  CreateTwinPayload,
  PlatformResponse,
  ProjectResponse,
  TwinAttachmentPayload,
  TwinSummary,
  TwinTask,
  TwinRunResponse,
} from "./types";

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "请求失败");
  }
  return data as T;
}

export function fetchProject(): Promise<ProjectResponse> {
  return requestJson<ProjectResponse>("/api/project");
}

export async function fetchProjectSpace(id: string): Promise<ProjectResponse> {
  const response = await requestJson<{
    project: {
      model: ProjectResponse["project"];
      stats: ProjectResponse["stats"];
    };
  }>(`/api/projects/${id}`);
  return {
    project: response.project.model,
    stats: response.project.stats,
    memory: null
  };
}

export function analyzeProject(
  message: string,
  projectId?: string
): Promise<AnalyzeResponse> {
  return requestJson<AnalyzeResponse>("/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message, projectId })
  });
}

export function fetchPlatform(): Promise<PlatformResponse> {
  return requestJson<PlatformResponse>("/api/platform");
}

export function fetchAihot(force = false): Promise<{ items: AihotItem[] }> {
  return requestJson<{ items: AihotItem[] }>(
    force ? "/api/aihot?refresh=1" : "/api/aihot"
  );
}

export function createTwin(
  payload: CreateTwinPayload
): Promise<{ twin: TwinSummary }> {
  return requestJson<{ twin: TwinSummary }>("/api/twins", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function updateTwin(
  id: string,
  payload: CreateTwinPayload
): Promise<{ twin: TwinSummary }> {
  return requestJson<{ twin: TwinSummary }>(`/api/twins/${id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function runTwin(
  id: string,
  input: string,
  projectId: string | null,
  attachments: TwinAttachmentPayload[] = []
): Promise<TwinRunResponse> {
  return requestJson<TwinRunResponse>(`/api/twins/${id}/run`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ input, projectId, attachments })
  });
}

export function fetchTask(id: string): Promise<{ task: TwinTask }> {
  return requestJson<{ task: TwinTask }>(`/api/tasks/${id}`);
}
