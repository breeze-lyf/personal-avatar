import { describe, expect, it, vi } from "vitest";
import { parseMiniMaxModel } from "../server/config";
import { createFallbackAnalysis } from "../server/fallback";
import { analyzeWithMiniMax } from "../server/minimax";

const modelContext = {
  projectName: "xiwu_digital_manufacturing",
  coreObject: "production_order",
  tables: [
    {
      id: "customer",
      label: "客户",
      category: "主数据",
      color: "#2E74B5",
      fields: [],
      isCore: false
    },
    {
      id: "production_order",
      label: "生产订单",
      category: "项目",
      color: "#0F6F8F",
      fields: [],
      isCore: true
    }
  ],
  relationships: [
    {
      id: "customer-production",
      source: "customer",
      target: "production_order",
      sourceField: "customer_id",
      targetField: "customer_id",
      cardinality: "one-to-many"
    }
  ]
};

describe("analyzeWithMiniMax", () => {
  it("sends an OpenAI-compatible request and parses structured ontology output", async () => {
    const fetcher = vi.fn(async (_url: URL | RequestInfo, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.model).toBe("MiniMax-M2.5");
      expect(body.messages[1].content).toContain("生产订单");
      expect(body.response_format).toEqual({ type: "json_object" });

      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: "生产订单是全链路核心对象。",
                  agents: [],
                  entities: ["production_order"],
                  relations: [],
                  semanticIssues: [],
                  recommendations: ["统一生产订单编号"],
                  memoryCandidate: "生产订单贯穿业务链路"
                })
              }
            }
          ]
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    });

    const result = await analyzeWithMiniMax({
      message: "分析核心对象",
      model: modelContext,
      config: {
        apiBase: "https://api.minimax.test/v1",
        apiKey: "secret",
        model: "MiniMax-M2.5",
        timeoutMs: 1000
      },
      fetcher
    });

    expect(result.mode).toBe("live");
    expect(result.entities).toContain("production_order");
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("returns the deterministic demo analysis when the provider rejects the request", async () => {
    const fetcher = vi.fn(async () => new Response("unauthorized", { status: 401 }));

    const result = await analyzeWithMiniMax({
      message: "分析风险",
      model: modelContext,
      config: {
        apiBase: "https://api.minimax.test/v1",
        apiKey: "bad-key",
        model: "MiniMax-M2.5",
        timeoutMs: 1000
      },
      fetcher
    });

    expect(result.mode).toBe("fallback");
    expect(result.summary).toContain("生产订单");
    expect(result.agents).toHaveLength(4);
  });

  it("ignores MiniMax thinking blocks that contain schema braces", async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '<think>需要输出 agents[{name,status}]</think>\\n{"summary":"真实结果","agents":[],"entities":["production_order"],"relations":[],"semanticIssues":[],"recommendations":[],"memoryCandidate":"真实结果"}'
              }
            }
          ]
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const result = await analyzeWithMiniMax({
      message: "分析",
      model: modelContext,
      config: {
        apiBase: "https://api.minimax.test/v1",
        apiKey: "secret",
        model: "MiniMax-M2.7",
        timeoutMs: 1000
      },
      fetcher
    });

    expect(result.mode).toBe("live");
    expect(result.summary).toBe("真实结果");
  });

  it("repairs common JSON formatting errors in model output", async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '{"summary":"容错结果","agents":[],"entities":["production_order"],"relations":[],"semanticIssues":["订单口径待统一",],"recommendations":["建立统一编码"],"memoryCandidate":"容错结果"}'
              }
            }
          ]
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const result = await analyzeWithMiniMax({
      message: "分析",
      model: modelContext,
      config: {
        apiBase: "https://api.minimax.test/v1",
        apiKey: "secret",
        model: "MiniMax-M2.7",
        timeoutMs: 1000
      },
      fetcher
    });

    expect(result.mode).toBe("live");
    expect(result.summary).toBe("容错结果");
    expect(result.semanticIssues).toEqual(["订单口径待统一"]);
  });
});

describe("createFallbackAnalysis", () => {
  it("provides graph-focus entities and actionable semantic findings", () => {
    const result = createFallbackAnalysis("分析这个模型", modelContext);

    expect(result.entities).toContain("production_order");
    expect(result.semanticIssues.length).toBeGreaterThan(0);
    expect(result.recommendations.length).toBeGreaterThan(0);
  });
});

describe("parseMiniMaxModel", () => {
  it("reads the first model from a JSON-encoded model list", () => {
    expect(parseMiniMaxModel(undefined, '["MiniMax-M2.7","MiniMax-M2.5"]')).toBe(
      "MiniMax-M2.7"
    );
  });
});
