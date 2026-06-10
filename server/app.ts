import cors from "cors";
import express, {
  type Express,
  type RequestHandler
} from "express";
import { join } from "node:path";
import type { OntologyModel } from "./dbml";
import type { OntologyAnalysis } from "./fallback";
import { appendMemory, readLatestMemory } from "./memory";

interface AppDependencies {
  model: OntologyModel;
  memoryDirectory: string;
  analyzer: (message: string) => Promise<OntologyAnalysis>;
  frontendMiddleware?: RequestHandler;
  productionAssets?: string;
}

export function createApp({
  model,
  memoryDirectory,
  analyzer,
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

  if (frontendMiddleware) {
    app.use(frontendMiddleware);
  } else if (productionAssets) {
    app.use(express.static(productionAssets));
    app.get("*", (_request, response) => {
      response.sendFile(join(productionAssets, "index.html"));
    });
  }

  return app;
}
