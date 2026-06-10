import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { parseDbml } from "../server/dbml";
import { createFallbackAnalysis } from "../server/fallback";
import type { TwinConfig } from "../server/twins";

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
    intro: "y"
  }
];

async function buildApp() {
  const memoryDirectory = await mkdtemp(join(tmpdir(), "twin-run-"));
  const model = parseDbml(source);
  return createApp({
    model,
    memoryDirectory,
    analyzer: async (message) => createFallbackAnalysis(message, model),
    twins,
    twinRunner: async (twin, input) => ({
      text: `PRD for ${twin.id}: ${input}`,
      mode: "hermes"
    })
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
    const response = await request(app)
      .post("/api/twins/product-manager/run")
      .send({ input: "门店巡检纪要" })
      .expect(200);
    expect(response.body.mode).toBe("hermes");
    expect(response.body.text).toContain("门店巡检纪要");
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
});
