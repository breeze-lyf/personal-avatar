import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { parseDbml } from "../server/dbml";
import { createFallbackAnalysis } from "../server/fallback";
import type { TwinConfig } from "../server/twins";
import type { RegisteredProject } from "../server/projects";

const source = `
Project demo {}
Table customer { customer_id varchar [pk, note: "客户ID"] }
`;

const twins: TwinConfig[] = [
  {
    id: "product-manager",
    name: "AI 产品经理分身",
    tagline: "PRD",
    view: "document",
    skill: "meeting-to-prd-workflow",
    inputLabel: "粘贴材料",
    intro: "y",
    actionLabel: "生成 PRD",
    outputLabel: "PRD 输出",
    agents: [{ id: "pm", name: "产品 Agent", role: "生成 PRD" }],
    stages: ["读取材料", "生成 PRD"]
  }
];

async function buildApp() {
  const memoryDirectory = await mkdtemp(join(tmpdir(), "twin-run-"));
  const model = parseDbml(source);
  const projects: RegisteredProject[] = [
    {
      id: "demo",
      name: "演示项目",
      description: "真实测试项目",
      status: "active",
      assets: {},
      directory: memoryDirectory,
      model,
      stats: { entities: 1, relations: 0, categories: 1 }
    }
  ];
  return createApp({
    model,
    memoryDirectory,
    analyzer: async (message) => createFallbackAnalysis(message, model),
    twins,
    projects,
    activityDirectory: memoryDirectory,
    twinRunner: async (twin, input, _project, report) => {
      report("hermes", "Hermes 正在执行");
      return {
      text: `PRD for ${twin.id}: ${input}`,
      mode: "hermes"
      };
    }
  });
}

describe("twin platform API", () => {
  it("lists registered twins", async () => {
    const app = await buildApp();
    const response = await request(app).get("/api/twins").expect(200);
    expect(response.body.twins).toHaveLength(1);
    expect(response.body.twins[0].id).toBe("product-manager");
  });

  it("runs a twin and returns its output", async () => {
    const app = await buildApp();
    const created = await request(app)
      .post("/api/twins/product-manager/run")
      .send({ input: "门店巡检纪要", projectId: "demo" })
      .expect(202);
    expect(created.body.task.status).toBe("queued");

    let response = await request(app)
      .get(`/api/tasks/${created.body.task.id}`)
      .expect(200);
    for (let index = 0; index < 10 && response.body.task.status !== "completed"; index += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      response = await request(app)
        .get(`/api/tasks/${created.body.task.id}`)
        .expect(200);
    }
    expect(response.body.task.status).toBe("completed");
    expect(response.body.task.result.mode).toBe("hermes");
    expect(response.body.task.result.text).toContain("门店巡检纪要");
    expect(response.body.task.events.map((event: { stage: string }) => event.stage))
      .toContain("hermes");
  });

  it("passes request attachments into the twin runtime input", async () => {
    const app = await buildApp();
    const created = await request(app)
      .post("/api/twins/product-manager/run")
      .send({
        input: "请参考附件",
        projectId: "demo",
        attachments: [
          {
            name: "note.md",
            contentBase64: Buffer.from("附件里的真实内容").toString("base64")
          }
        ]
      })
      .expect(202);

    let response = await request(app)
      .get(`/api/tasks/${created.body.task.id}`)
      .expect(200);
    for (let index = 0; index < 10 && response.body.task.status !== "completed"; index += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      response = await request(app)
        .get(`/api/tasks/${created.body.task.id}`)
        .expect(200);
    }

    expect(response.body.task.result.text).toContain("附件里的真实内容");
  });

  it("rejects empty input", async () => {
    const app = await buildApp();
    await request(app)
      .post("/api/twins/product-manager/run")
      .send({ input: "" })
      .expect(400);
  });

  it("returns 404 for unknown twin", async () => {
    const app = await buildApp();
    await request(app)
      .post("/api/twins/ghost/run")
      .send({ input: "x" })
      .expect(404);
  });

  it("returns only registered real projects and the latest real activity", async () => {
    const app = await buildApp();
    const response = await request(app).get("/api/platform").expect(200);

    expect(response.body.projects).toHaveLength(1);
    expect(response.body.projects[0]).toMatchObject({
      id: "demo",
      name: "演示项目",
      stats: { entities: 1, relations: 0 }
    });
    expect(response.body.latestActivity).toBeNull();
  });
});
