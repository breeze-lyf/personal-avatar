export interface OntologyField {
  name: string;
  type: string;
  note?: string;
  primaryKey: boolean;
}

export interface OntologyTable {
  id: string;
  label: string;
  category: string;
  color: string;
  fields: OntologyField[];
  isCore: boolean;
}

export interface OntologyRelationship {
  id: string;
  source: string;
  target: string;
  sourceField: string;
  targetField: string;
  cardinality: string;
}

export interface ProjectResponse {
  project: {
    projectName: string;
    coreObject: string;
    tables: OntologyTable[];
    relationships: OntologyRelationship[];
  };
  stats: {
    entities: number;
    relations: number;
    categories: number;
  };
  memory: {
    timestamp: string;
    summary: string;
    entities: string[];
    mode: "live" | "fallback";
  } | null;
}

export interface AgentFinding {
  name: string;
  status: "completed";
  finding: string;
}

export interface Analysis {
  summary: string;
  agents: AgentFinding[];
  entities: string[];
  relations: Array<{
    source: string;
    target: string;
    meaning: string;
  }>;
  semanticIssues: string[];
  recommendations: string[];
  memoryCandidate: string;
  mode: "live" | "fallback";
}

export interface AnalyzeResponse {
  analysis: Analysis;
  memorySynced: boolean;
  memory: ProjectResponse["memory"];
}

export interface TwinSummary {
  id: string;
  name: string;
  tagline: string;
  view: "graph" | "document" | "news";
  skill: string | null;
  inputLabel: string;
  intro: string;
  actionLabel: string;
  outputLabel: string;
  agents: Array<{
    id: string;
    name: string;
    role: string;
  }>;
  stages: string[];
  documentCount?: number;
}

export interface TwinRunResponse {
  task: TwinTask;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  status: "active" | "archived";
  assets: { dbml?: string };
  stats: {
    entities: number;
    relations: number;
    categories: number;
  };
}

export interface ActivityRecord {
  timestamp: string;
  twinId: string;
  twinName: string;
  projectId: string | null;
  projectName: string | null;
  skill: string | null;
  mode: "hermes" | "fallback" | "live" | "minimax";
  durationMs: number;
  inputSummary: string;
  outputSummary: string;
}

export interface PlatformResponse {
  twins: TwinSummary[];
  projects: ProjectSummary[];
  latestActivity: ActivityRecord | null;
}

export interface AihotItem {
  id: string;
  title: string;
  summary: string;
  reason: string;
  source: string;
  tags: string[];
  url: string;
  dateLabel: string;
  timeLabel: string;
  score: number | null;
}

export interface CreateTwinPayload {
  name: string;
  tagline: string;
  prompt: string;
  skillFile: {
    name: string;
    contentBase64: string;
  } | null;
  documents: Array<{
    name: string;
    contentBase64: string;
  }>;
}

export interface TwinAttachmentPayload {
  name: string;
  contentBase64: string;
}

export interface TwinTask {
  id: string;
  twinId: string;
  projectId: string | null;
  status: "queued" | "running" | "completed" | "failed";
  stage: string;
  message: string;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  events: Array<{
    stage: string;
    message: string;
    timestamp: string;
  }>;
  result: {
    text: string;
    mode: "hermes" | "fallback" | "minimax";
    artifacts?: Array<{
      name: string;
      mimeType: string;
      size: number;
      contentBase64: string;
    }>;
  } | null;
  error: string | null;
}
