import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseDbml } from "../server/dbml";

const source = readFileSync(
  new URL("../data/xiwu-er-model.dbml", import.meta.url),
  "utf8"
);

describe("parseDbml", () => {
  it("extracts the Xiwu domain model into graph-ready ontology data", () => {
    const result = parseDbml(source);

    expect(result.tables.length).toBeGreaterThanOrEqual(35);
    expect(result.relationships.length).toBeGreaterThanOrEqual(50);
    expect(result.tables.find((table) => table.id === "customer")?.label).toBe(
      "客户"
    );
    expect(
      result.tables.find((table) => table.id === "production_order")?.isCore
    ).toBe(true);
    expect(
      result.relationships.some(
        (relation) =>
          relation.source === "sales_order" &&
          relation.target === "production_order"
      )
    ).toBe(true);
  });
});
