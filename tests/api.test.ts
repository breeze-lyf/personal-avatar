import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { parseDbml } from "../server/dbml";
import { createFallbackAnalysis } from "../server/fallback";

const source = `
Project demo {}
Table customer {
  customer_id varchar [pk, note: "客户ID"]
}
Table production_order {
  production_order_no varchar [pk, note: "核心编号"]
  customer_id varchar
}
Ref: customer.customer_id < production_order.customer_id
`;

describe("ontology twin API", () => {
  it("returns project graph data and current memory state", async () => {
    const memoryDirectory = await mkdtemp(join(tmpdir(), "ontology-api-"));
    const model = parseDbml(source);
    const app = createApp({
      model,
      memoryDirectory,
      analyzer: async (message) => createFallbackAnalysis(message, model)
    });

    const response = await request(app).get("/api/project").expect(200);

    expect(response.body.project.coreObject).toBe("production_order");
    expect(response.body.project.tables).toHaveLength(2);
    expect(response.body.memory).toBeNull();
  });

  it("validates input, analyzes the model and reports memory synchronization", async () => {
    const memoryDirectory = await mkdtemp(join(tmpdir(), "ontology-api-"));
    const model = parseDbml(source);
    const app = createApp({
      model,
      memoryDirectory,
      analyzer: async (message) => createFallbackAnalysis(message, model)
    });

    await request(app).post("/api/analyze").send({ message: "" }).expect(400);

    const response = await request(app)
      .post("/api/analyze")
      .send({ message: "分析核心业务对象" })
      .expect(200);

    expect(response.body.analysis.mode).toBe("fallback");
    expect(response.body.memorySynced).toBe(true);
    expect(response.body.memory.summary).toContain("生产订单");
  });
});
