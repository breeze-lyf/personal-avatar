import type { OntologyModel } from "./dbml";
import {
  createFallbackAnalysis,
  type OntologyAnalysis
} from "./fallback";
import type { MiniMaxConfig } from "./config";
import { buildOntologyPrompt } from "./prompt";
import { jsonrepair } from "jsonrepair";

interface AnalyzeInput {
  message: string;
  model: OntologyModel;
  config: MiniMaxConfig;
  fetcher?: typeof fetch;
}

function extractJson(content: string): unknown {
  const cleaned = content
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error("MiniMax response did not contain JSON");
  }
  const candidate = cleaned.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    return JSON.parse(jsonrepair(candidate));
  }
}

function normalizeAnalysis(value: unknown): Omit<OntologyAnalysis, "mode"> {
  const analysis = value as Partial<OntologyAnalysis>;
  if (!analysis.summary || !Array.isArray(analysis.entities)) {
    throw new Error("MiniMax response was missing required fields");
  }
  return {
    summary: analysis.summary,
    agents: Array.isArray(analysis.agents) ? analysis.agents : [],
    entities: analysis.entities,
    relations: Array.isArray(analysis.relations) ? analysis.relations : [],
    semanticIssues: Array.isArray(analysis.semanticIssues)
      ? analysis.semanticIssues
      : [],
    recommendations: Array.isArray(analysis.recommendations)
      ? analysis.recommendations
      : [],
    memoryCandidate: analysis.memoryCandidate ?? analysis.summary
  };
}

export async function analyzeWithMiniMax({
  message,
  model,
  config,
  fetcher = fetch
}: AnalyzeInput): Promise<OntologyAnalysis> {
  if (!config.apiKey || !config.model) {
    return createFallbackAnalysis(message, model);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetcher(
      `${config.apiBase.replace(/\/$/, "")}/chat/completions`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${config.apiKey}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.2,
          max_tokens: 1600,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "你是罗宇锋数字分身的本体分析引擎。输出必须准确、可解释、可回灌。"
            },
            {
              role: "user",
              content: buildOntologyPrompt(message, model)
            }
          ]
        }),
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(`MiniMax request failed with ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) throw new Error("MiniMax returned an empty response");

    return {
      ...normalizeAnalysis(extractJson(content)),
      mode: "live"
    };
  } catch (error) {
    console.warn(
      `[MiniMax] switched to fallback: ${
        error instanceof Error ? error.message : "unknown provider error"
      }`
    );
    return createFallbackAnalysis(message, model);
  } finally {
    clearTimeout(timeout);
  }
}
