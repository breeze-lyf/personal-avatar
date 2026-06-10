import type {
  AnalyzeResponse,
  ProjectResponse,
  TwinRunResponse,
  TwinSummary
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

export function analyzeProject(message: string): Promise<AnalyzeResponse> {
  return requestJson<AnalyzeResponse>("/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message })
  });
}

export function fetchTwins(): Promise<{ twins: TwinSummary[] }> {
  return requestJson<{ twins: TwinSummary[] }>("/api/twins");
}

export function runTwin(
  id: string,
  input: string
): Promise<TwinRunResponse> {
  return requestJson<TwinRunResponse>(`/api/twins/${id}/run`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ input })
  });
}
