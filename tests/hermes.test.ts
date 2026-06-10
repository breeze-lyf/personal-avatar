import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { draftWithFallback, runTwinWithHermes } from "../server/hermes";
import type { TwinConfig } from "../server/twins";

const pmTwin: TwinConfig = {
  id: "product-manager",
  name: "AI 产品经理分身",
  tagline: "PRD",
  view: "document",
  skill: "meeting-to-prd-workflow",
  inputLabel: "粘贴材料",
  intro: "y"
};

function fakeSpawn(stdout: string, code: number) {
  return () => {
    const child = new EventEmitter() as EventEmitter & {
      stdout: EventEmitter;
      stderr: EventEmitter;
    };
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    queueMicrotask(() => {
      child.stdout.emit("data", Buffer.from(stdout));
      child.emit("close", code);
    });
    return child;
  };
}

describe("hermes runtime", () => {
  it("returns hermes stdout text on success", async () => {
    const result = await runTwinWithHermes(pmTwin, "会议纪要内容", {
      spawnFn: fakeSpawn("# PRD 正文\n生成成功", 0) as never,
      timeoutMs: 1000
    });
    expect(result.mode).toBe("hermes");
    expect(result.text).toContain("PRD 正文");
  });

  it("throws when hermes exits non-zero", async () => {
    await expect(
      runTwinWithHermes(pmTwin, "x", {
        spawnFn: fakeSpawn("", 1) as never,
        timeoutMs: 1000
      })
    ).rejects.toThrow();
  });

  it("draftWithFallback calls minimax anthropic endpoint and extracts text", async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({ content: [{ type: "text", text: "降级 PRD" }] }),
        { status: 200 }
      )
    );
    const result = await draftWithFallback(pmTwin, "材料", {
      apiKey: "k",
      skillText: "skill 全文",
      fetcher: fetcher as never
    });
    expect(result.mode).toBe("fallback");
    expect(result.text).toBe("降级 PRD");
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
