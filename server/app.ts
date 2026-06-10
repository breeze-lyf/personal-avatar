import cors from "cors";
import express, {
  type Express,
  type RequestHandler
} from "express";
import { join } from "node:path";
import type { OntologyModel } from "./dbml";
import type { OntologyAnalysis } from "./fallback";
import { appendMemory, readLatestMemory } from "./memory";
import type { TwinConfig } from "./twins";
import type { TwinRunResult } from "./hermes";

interface AppDependencies {
  model: OntologyModel;
  memoryDirectory: string;
  analyzer: (message: string) => Promise<OntologyAnalysis>;
  twins?: TwinConfig[];
  twinRunner?: (twin: TwinConfig, input: string) => Promise<TwinRunResult>;
  frontendMiddleware?: RequestHandler;
  productionAssets?: string;
}

export function createApp({
  model,
  memoryDirectory,
  analyzer,
  twins = [],
  twinRunner,
  frontendMiddleware,
  productionAssets
}: AppDependencies): Express {
  const app = express();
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
    response.json({ analysis, memory, memorySynced: true });
  });

  app.get("/api/twins", (_request, response) => {
    response.json({ twins });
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
    try {
      const result = await twinRunner(twin, input);
      response.json(result);
    } catch (error) {
      response.status(502).json({
        error: error instanceof Error ? error.message : "分身执行失败"
      });
    }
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
