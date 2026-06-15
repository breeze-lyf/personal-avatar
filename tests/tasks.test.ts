import { describe, expect, it } from "vitest";
import { TaskStore } from "../server/tasks";

describe("task store", () => {
  it("reports actual stages emitted by the runner and completes with its result", async () => {
    const store = new TaskStore();
    const task = store.create({
      twinId: "product-manager",
      projectId: "xiwu",
      input: "会议纪要",
      run: async (report) => {
        report("hermes", "Hermes 正在执行");
        return { text: "真实 PRD", mode: "hermes" };
      }
    });

    expect(task.status).toBe("queued");
    await store.waitFor(task.id);

    const completed = store.get(task.id);
    expect(completed?.status).toBe("completed");
    expect(completed?.stage).toBe("completed");
    expect(completed?.result?.text).toBe("真实 PRD");
    expect(completed?.events.map((event) => event.stage)).toEqual([
      "queued",
      "running",
      "hermes",
      "completed"
    ]);
  });

  it("records the real failure instead of leaving a simulated progress state", async () => {
    const store = new TaskStore();
    const task = store.create({
      twinId: "product-manager",
      projectId: null,
      input: "x",
      run: async () => {
        throw new Error("provider unavailable");
      }
    });

    await store.waitFor(task.id);

    expect(store.get(task.id)?.status).toBe("failed");
    expect(store.get(task.id)?.error).toContain("provider unavailable");
  });
});
