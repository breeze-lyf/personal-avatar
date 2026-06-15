import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildProjectContext, loadProjects } from "../server/projects";

describe("project registry", () => {
  it("derives real project statistics from the registered DBML asset", async () => {
    const root = await mkdtemp(join(tmpdir(), "projects-"));
    const projectDir = join(root, "xiwu");
    await mkdir(projectDir, { recursive: true });
    await writeFile(
      join(projectDir, "model.dbml"),
      `
Project demo {}
Table customer {
  id varchar [pk]
}
Table production_order {
  id varchar [pk]
  customer_id varchar
}
Ref: customer.id < production_order.customer_id
`,
      "utf8"
    );
    await writeFile(
      join(projectDir, "project.json"),
      JSON.stringify({
        id: "xiwu",
        name: "希屋非标制造",
        description: "真实 DBML 项目",
        status: "active",
        assets: { dbml: "model.dbml" }
      }),
      "utf8"
    );

    const projects = await loadProjects(root);

    expect(projects).toHaveLength(1);
    expect(projects[0].stats).toEqual({
      entities: 2,
      relations: 1,
      categories: 1
    });
    expect(projects[0].model?.coreObject).toBe("production_order");
  });

  it("ignores invalid project configurations instead of inventing defaults", async () => {
    const root = await mkdtemp(join(tmpdir(), "projects-"));
    await mkdir(join(root, "invalid"), { recursive: true });
    await writeFile(
      join(root, "invalid", "project.json"),
      JSON.stringify({ name: "缺少 ID" }),
      "utf8"
    );

    await expect(loadProjects(root)).resolves.toEqual([]);
  });

  it("builds executable context from the project's real ontology model", async () => {
    const root = await mkdtemp(join(tmpdir(), "projects-"));
    const projectDir = join(root, "demo");
    await mkdir(projectDir, { recursive: true });
    await writeFile(
      join(projectDir, "model.dbml"),
      `
Project demo {}
Table production_order {
  id varchar [pk]
  customer_id varchar
}
Table receipt {
  id varchar [pk]
  production_order_id varchar
}
Ref: production_order.id < receipt.production_order_id
`,
      "utf8"
    );
    await writeFile(
      join(projectDir, "project.json"),
      JSON.stringify({
        id: "demo",
        name: "真实演示项目",
        description: "订单到回款",
        status: "active",
        assets: { dbml: "model.dbml" }
      }),
      "utf8"
    );

    const [project] = await loadProjects(root);
    const context = buildProjectContext(project);

    expect(context).toContain("真实演示项目");
    expect(context).toContain("核心对象：production_order");
    expect(context).toContain("生产订单(production_order)");
    expect(context).toContain("客户回款(receipt)");
    expect(context).toContain("2 个对象，1 条关系");
  });
});
