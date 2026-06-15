import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appendActivity, readLatestActivity } from "../server/activity";

describe("real activity memory", () => {
  it("persists twin, project, runtime, duration and output summary", async () => {
    const directory = await mkdtemp(join(tmpdir(), "activity-"));

    await appendActivity(directory, {
      twinId: "product-manager",
      twinName: "AI 产品经理分身",
      projectId: "xiwu",
      projectName: "希屋非标制造",
      skill: "meeting-to-prd-workflow",
      mode: "hermes",
      durationMs: 1234,
      inputSummary: "会议纪要",
      outputSummary: "生成了真实 PRD"
    });

    const latest = await readLatestActivity(directory);
    expect(latest).toMatchObject({
      twinId: "product-manager",
      projectId: "xiwu",
      mode: "hermes",
      durationMs: 1234,
      outputSummary: "生成了真实 PRD"
    });
  });
});
