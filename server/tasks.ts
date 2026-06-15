import { randomUUID } from "node:crypto";
import type { TwinRunResult } from "./hermes";

export type TaskStatus = "queued" | "running" | "completed" | "failed";

export interface TaskEvent {
  stage: string;
  message: string;
  timestamp: string;
}

export interface TwinTask {
  id: string;
  twinId: string;
  projectId: string | null;
  input: string;
  status: TaskStatus;
  stage: string;
  message: string;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  events: TaskEvent[];
  result: TwinRunResult | null;
  error: string | null;
}

interface CreateTaskInput {
  twinId: string;
  projectId: string | null;
  input: string;
  run: (
    report: (stage: string, message: string) => void
  ) => Promise<TwinRunResult>;
}

export class TaskStore {
  private readonly tasks = new Map<string, TwinTask>();
  private readonly executions = new Map<string, Promise<void>>();

  create({ twinId, projectId, input, run }: CreateTaskInput): TwinTask {
    const createdAt = new Date().toISOString();
    const task: TwinTask = {
      id: randomUUID(),
      twinId,
      projectId,
      input,
      status: "queued",
      stage: "queued",
      message: "任务已进入执行队列",
      createdAt,
      startedAt: null,
      completedAt: null,
      events: [
        { stage: "queued", message: "任务已进入执行队列", timestamp: createdAt }
      ],
      result: null,
      error: null
    };
    this.tasks.set(task.id, task);

    const execution = Promise.resolve().then(async () => {
      task.status = "running";
      task.startedAt = new Date().toISOString();
      this.report(task, "running", "运行时已启动");
      try {
        task.result = await run((stage, message) =>
          this.report(task, stage, message)
        );
        task.status = "completed";
        task.completedAt = new Date().toISOString();
        this.report(task, "completed", "任务执行完成");
      } catch (error) {
        task.status = "failed";
        task.completedAt = new Date().toISOString();
        task.error =
          error instanceof Error ? error.message : "未知执行错误";
        this.report(task, "failed", task.error);
      }
    });
    this.executions.set(task.id, execution);
    return task;
  }

  get(id: string): TwinTask | undefined {
    return this.tasks.get(id);
  }

  async waitFor(id: string): Promise<void> {
    await this.executions.get(id);
  }

  private report(task: TwinTask, stage: string, message: string): void {
    task.stage = stage;
    task.message = message;
    task.events.push({
      stage,
      message,
      timestamp: new Date().toISOString()
    });
  }
}

