import cors from "cors";
import express, {
  type Express,
  type RequestHandler
} from "express";
import { join } from "node:path";
import { resolve } from "node:path";
import type { OntologyModel } from "./dbml";
import type { OntologyAnalysis } from "./fallback";
import { appendMemory, readLatestMemory } from "./memory";
import {
  createTwinFromUpload,
  updateTwinFromUpload,
  type CreateTwinInput,
  type TwinConfig
} from "./twins";
import type { TwinRunResult } from "./hermes";
import type { RegisteredProject } from "./projects";
import { TaskStore } from "./tasks";
import { appendActivity, readLatestActivity } from "./activity";
import { loadAihotItems } from "./aihot";

interface AppDependencies {
  model: OntologyModel;
  memoryDirectory: string;
  analyzer: (message: string) => Promise<OntologyAnalysis>;
  twins?: TwinConfig[];
  projects?: RegisteredProject[];
  activityDirectory?: string;
  twinsDirectory?: string;
  skillsDirectory?: string;
  uploadsDirectory?: string;
  twinRunner?: (
    twin: TwinConfig,
    input: string,
    project: RegisteredProject | null,
    report: (stage: string, message: string) => void
  ) => Promise<TwinRunResult>;
  frontendMiddleware?: RequestHandler;
  productionAssets?: string;
}

export function createApp({
  model,
  memoryDirectory,
  analyzer,
  twins = [],
  projects = [],
  activityDirectory = memoryDirectory,
  twinsDirectory = resolve(process.cwd(), "twins"),
  skillsDirectory = resolve(process.cwd(), "skills"),
  uploadsDirectory = resolve(process.cwd(), "uploads", "twins"),
  twinRunner,
  frontendMiddleware,
  productionAssets
}: AppDependencies): Express {
  const app = express();
  const taskStore = new TaskStore();
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ ok: true });
  });

  app.get("/api/project", async (_request, response) => {
    response.json({
      project: model,
      stats: {
        entities: model.tables.length,
        relations: model.relationships.length,
        categories: new Set(model.tables.map((table) => table.category)).size
      },
      memory: await readLatestMemory(memoryDirectory)
    });
  });

  app.post("/api/analyze", async (request, response) => {
    const startedAt = Date.now();
    const message =
      typeof request.body?.message === "string"
        ? request.body.message.trim()
        : "";
    if (!message) {
      response.status(400).json({ error: "请输入需要分身处理的任务。" });
      return;
    }

    const analysis = await analyzer(message);
    const memory = await appendMemory({
      directory: memoryDirectory,
      message,
      analysis
    });
    const projectId =
      typeof request.body?.projectId === "string"
        ? request.body.projectId
        : projects[0]?.id ?? null;
    const project = projects.find((item) => item.id === projectId) ?? null;
    await appendActivity(activityDirectory, {
      twinId: "ontology",
      twinName: twins.find((item) => item.id === "ontology")?.name ?? "本体分身",
      projectId: project?.id ?? null,
      projectName: project?.name ?? null,
      skill: null,
      mode: analysis.mode === "live" ? "live" : "fallback",
      durationMs: Date.now() - startedAt,
      inputSummary: summarize(message),
      outputSummary: summarize(analysis.summary)
    });
    response.json({ analysis, memory, memorySynced: true });
  });

  app.get("/api/twins", (_request, response) => {
    response.json({ twins });
  });

  app.get("/api/aihot", async (request, response) => {
    try {
      const force = request.query.refresh === "1";
      const items = await loadAihotItems(24, force);
      response.json({ items });
    } catch (error) {
      response.status(502).json({
        error: error instanceof Error ? error.message : "AI 热点加载失败。"
      });
    }
  });

  app.post("/api/twins", async (request, response) => {
    try {
      const twin = await createTwinFromUpload({
        input: request.body as CreateTwinInput,
        twinsDirectory,
        skillsDirectory,
        uploadsDirectory
      });
      const existingIndex = twins.findIndex((item) => item.id === twin.id);
      if (existingIndex >= 0) {
        twins[existingIndex] = twin;
      } else {
        twins.push(twin);
      }
      twins.sort((a, b) => a.id.localeCompare(b.id));
      response.status(201).json({ twin });
    } catch (error) {
      response.status(400).json({
        error: error instanceof Error ? error.message : "分身创建失败。"
      });
    }
  });

  app.put("/api/twins/:id", async (request, response) => {
    const existing = twins.find((item) => item.id === request.params.id);
    if (!existing) {
      response.status(404).json({ error: "分身不存在。" });
      return;
    }
    try {
      const twin = await updateTwinFromUpload({
        id: existing.id,
        existing,
        input: request.body as CreateTwinInput,
        twinsDirectory,
        skillsDirectory,
        uploadsDirectory
      });
      twins[twins.findIndex((item) => item.id === twin.id)] = twin;
      response.json({ twin });
    } catch (error) {
      response.status(400).json({
        error: error instanceof Error ? error.message : "分身更新失败。"
      });
    }
  });

  app.get("/api/platform", async (_request, response) => {
    response.json({
      twins,
      projects: projects.map(({ directory: _directory, model: _model, ...project }) => project),
      latestActivity: await readLatestActivity(activityDirectory)
    });
  });

  app.get("/api/projects/:id", (request, response) => {
    const project = projects.find((item) => item.id === request.params.id);
    if (!project) {
      response.status(404).json({ error: "项目空间不存在。" });
      return;
    }
    const { directory: _directory, ...publicProject } = project;
    response.json({ project: publicProject });
  });

  app.post("/api/twins/:id/run", async (request, response) => {
    const twin = twins.find((item) => item.id === request.params.id);
    if (!twin) {
      response.status(404).json({ error: "分身不存在。" });
      return;
    }
    const input =
      typeof request.body?.input === "string"
        ? request.body.input.trim()
        : "";
    if (!input) {
      response.status(400).json({ error: "请输入需要分身处理的材料。" });
      return;
    }
    if (!twinRunner) {
      response.status(503).json({ error: "分身运行时未配置。" });
      return;
    }
    const projectId =
      typeof request.body?.projectId === "string"
        ? request.body.projectId
        : null;
    const project = projectId
      ? projects.find((item) => item.id === projectId) ?? null
      : null;
    if (projectId && !project) {
      response.status(404).json({ error: "项目空间不存在。" });
      return;
    }

    const attachmentsContext = buildRequestAttachmentsContext(
      request.body?.attachments
    );
    const executableInput = [input, attachmentsContext]
      .filter(Boolean)
      .join("\n\n---\n\n");

    const task = taskStore.create({
      twinId: twin.id,
      projectId,
      input,
      run: async (report) => {
        const startedAt = Date.now();
        const result = await twinRunner(twin, executableInput, project, report);
        await appendActivity(activityDirectory, {
          twinId: twin.id,
          twinName: twin.name,
          projectId: project?.id ?? null,
          projectName: project?.name ?? null,
          skill: twin.skill,
          mode: result.mode,
          durationMs: Date.now() - startedAt,
          inputSummary: summarize(input),
          outputSummary: summarizeTwinResult(
            twin,
            project,
            result
          )
        });
        return result;
      }
    });
    response.status(202).json({ task });
  });

  app.get("/api/tasks/:id", (request, response) => {
    const task = taskStore.get(request.params.id);
    if (!task) {
      response.status(404).json({ error: "任务不存在。" });
      return;
    }
    response.json({ task });
  });

  if (frontendMiddleware) {
    app.use(frontendMiddleware);
  } else if (productionAssets) {
    app.use(express.static(productionAssets));
    app.use((_request, response) => {
      response.sendFile(join(productionAssets, "index.html"));
    });
  }

  return app;
}

function summarize(value: string, limit = 180): string {
  return value.replace(/\s+/g, " ").trim().slice(0, limit);
}

function buildRequestAttachmentsContext(value: unknown): string {
  if (!Array.isArray(value) || value.length === 0) return "";
  const chunks = value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const attachment = item as {
      name?: unknown;
      contentBase64?: unknown;
    };
    if (
      typeof attachment.name !== "string" ||
      typeof attachment.contentBase64 !== "string"
    ) {
      return [];
    }
    const content = Buffer.from(attachment.contentBase64, "base64")
      .toString("utf8")
      .replace(/\u0000/g, "")
      .slice(0, 8000)
      .trim();
    return [
      `## 本次对话上传附件：${attachment.name}\n${
        content || "该附件不是可直接读取的文本格式，已记录文件名。"
      }`
    ];
  });
  return chunks.length
    ? `以下是用户本次对话上传的附件上下文：\n${chunks.join("\n\n")}`
    : "";
}

function summarizeTwinResult(
  twin: TwinConfig,
  project: RegisteredProject | null,
  result: TwinRunResult
): string {
  const title =
    result.text
      .split("\n")
      .map((line) => line.replace(/^#+\s*/, "").trim())
      .find(Boolean) ?? twin.outputLabel;
  const projectText = project ? `“${project.name}”项目` : "当前任务";
  return `${twin.name}已完成${projectText}的${twin.outputLabel}：${title}（${result.text.length} 字）`;
}
