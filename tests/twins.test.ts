import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadTwins } from "../server/twins";

async function seedTwin(root: string, id: string, body: Record<string, unknown>) {
  const dir = join(root, id);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "twin.json"), JSON.stringify(body), "utf8");
}

describe("twin registry", () => {
  it("loads every twin.json under the directory", async () => {
    const root = await mkdtemp(join(tmpdir(), "twins-"));
    await seedTwin(root, "ontology", {
      id: "ontology",
      name: "本体分身",
      tagline: "图谱",
      view: "graph",
      skill: null,
      inputLabel: "输入任务",
      intro: "x",
      actionLabel: "开始分析",
      outputLabel: "分析结果",
      agents: [
        { id: "chief", name: "Chief Agent", role: "拆解任务" }
      ],
      stages: ["分析中"]
    });
    await seedTwin(root, "product-manager", {
      id: "product-manager",
      name: "AI 产品经理分身",
      tagline: "PRD",
      view: "document",
      skill: "meeting-to-prd-workflow",
      inputLabel: "粘贴材料",
      intro: "y",
      actionLabel: "生成 PRD",
      outputLabel: "PRD 输出",
      agents: [
        { id: "pm", name: "产品 Agent", role: "生成 PRD" }
      ],
      stages: ["读取材料", "生成 PRD"]
    });

    const twins = await loadTwins(root);

    expect(twins).toHaveLength(2);
    const pm = twins.find((t) => t.id === "product-manager");
    expect(pm?.skill).toBe("meeting-to-prd-workflow");
    expect(pm?.view).toBe("document");
    expect(pm?.agents[0].name).toBe("产品 Agent");
    expect(pm?.stages).toEqual(["读取材料", "生成 PRD"]);
  });

  it("ignores directories without twin.json", async () => {
    const root = await mkdtemp(join(tmpdir(), "twins-"));
    await mkdir(join(root, "empty"), { recursive: true });
    await seedTwin(root, "ontology", {
      id: "ontology",
      name: "本体分身",
      tagline: "图谱",
      view: "graph",
      skill: null,
      inputLabel: "输入任务",
      intro: "x",
      actionLabel: "开始分析",
      outputLabel: "分析结果",
      agents: [],
      stages: []
    });

    const twins = await loadTwins(root);

    expect(twins).toHaveLength(1);
    expect(twins[0].id).toBe("ontology");
  });
});
