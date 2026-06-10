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
  view: "graph" | "document";
  skill: string | null;
  inputLabel: string;
  intro: string;
}

export interface TwinRunResponse {
  text: string;
  mode: "hermes" | "fallback";
}
