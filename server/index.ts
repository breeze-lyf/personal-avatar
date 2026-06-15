import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createServer as createViteServer } from "vite";
import { createApp } from "./app";
import { loadMiniMaxConfig } from "./config";
import { parseDbml } from "./dbml";
import { analyzeWithMiniMax } from "./minimax";
import { loadTwins } from "./twins";
import { buildProjectContext, loadProjects } from "./projects";
import {
  draftWithFallback,
  type TwinRunResult
} from "./hermes";
import type { TwinConfig } from "./twins";

const root = process.cwd();
const config = loadMiniMaxConfig();
const twins = await loadTwins(resolve(root, "twins"));
await Promise.all(
  twins.map(async (twin) => {
    const uploadDirectory = resolve(root, "uploads", "twins", twin.skill ?? twin.id);
    const documents = await readdir(uploadDirectory, {
      withFileTypes: true
    }).catch(() => []);
    twin.documentCount = documents.filter((entry) => entry.isFile()).length;
  })
);
const projects = await loadProjects(resolve(root, "projects"));
const ontologyProject = projects.find((project) => project.model);
const model =
  ontologyProject?.model ??
  parseDbml(await readFile(resolve(root, "data/xiwu-er-model.dbml"), "utf8"));

async function readSkillText(skill: string | null): Promise<string> {
  if (!skill) return "";
  try {
    return await readFile(
      resolve(root, "skills", skill, "SKILL.md"),
      "utf8"
    );
  } catch {
    return "";
  }
}

async function readAttachmentContext(twin: TwinConfig): Promise<string> {
  const uploadDir = resolve(root, "uploads", "twins", twin.skill ?? twin.id);
  const entries = await readdir(uploadDir, { withFileTypes: true }).catch(
    () => []
  );
  const chunks: string[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const path = resolve(uploadDir, entry.name);
    const buffer = await readFile(path).catch(() => null);
    if (!buffer) continue;
    const text = buffer.toString("utf8").replace(/\u0000/g, "").slice(0, 8000);
    chunks.push(`## 附件：${entry.name}\n${text}`);
  }
  return chunks.join("\n\n");
}

async function runTwin(
  twin: TwinConfig,
  input: string,
  project: (typeof projects)[number] | null,
  report: (stage: string, message: string) => void
): Promise<TwinRunResult> {
  const skillText = await readSkillText(twin.skill);
  const attachmentContext = await readAttachmentContext(twin);
  const projectContext = buildProjectContext(project);
  const executableInput = [
    input,
    projectContext
      ? `以下是系统从当前项目空间装载的真实上下文：\n${projectContext}`
      : "",
    attachmentContext
      ? `以下是该分身上传附件形成的上下文：\n${attachmentContext}`
      : ""
  ].filter(Boolean).join("\n\n---\n\n");
  report("minimax", "MiniMax 正在执行数字分身任务");
  const result = await draftWithFallback(twin, executableInput, {
    apiKey: config.apiKey,
    apiBase: config.apiBase,
    model: config.model,
    timeoutMs: Math.max(config.timeoutMs, 120000),
    skillText
  });
  return { ...result, mode: "minimax" };
}

const port = Number(process.env.PORT ?? 8787);
const isProduction = process.env.NODE_ENV === "production";

const vite = isProduction
  ? null
  : await createViteServer({
      root,
      server: { middlewareMode: true },
      appType: "spa"
    });

const app = createApp({
  model,
  memoryDirectory: resolve(root, "memory"),
  analyzer: (message) =>
    analyzeWithMiniMax({
      message,
      model,
      config
    }),
  twins,
  projects,
  activityDirectory: resolve(root, "memory"),
  twinRunner: runTwin,
  frontendMiddleware: vite?.middlewares,
  productionAssets: isProduction ? resolve(root, "dist") : undefined
});

app.listen(port, () => {
  console.log(`罗宇锋数字分身已启动：http://localhost:${port}`);
});
