import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appendMemory, readLatestMemory } from "../server/memory";

describe("memory writer", () => {
  it("appends the conversation and context sync records", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ontology-memory-"));

    await appendMemory({
      directory,
      message: "分析希屋模型",
      analysis: {
        mode: "live",
        summary: "生产订单是核心对象。",
        agents: [
          {
            name: "本体建模 Agent",
            status: "completed",
            finding: "识别核心对象"
          }
        ],
        entities: ["production_order"],
        relations: [],
        semanticIssues: [],
        recommendations: ["统一编号"],
        memoryCandidate: "生产订单贯穿全链路"
      }
    });

    const conversation = await readFile(
      join(directory, "conversation-memory.md"),
      "utf8"
    );
    const syncLog = await readFile(
      join(directory, "context-sync-log.md"),
      "utf8"
    );

    expect(conversation).toContain("分析希屋模型");
    expect(conversation).toContain("production_order");
    expect(conversation).toContain("本体建模 Agent");
    expect(syncLog).toContain("live");
    expect((await readLatestMemory(directory))?.summary).toContain("生产订单");
  });
});
