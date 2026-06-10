import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createServer as createViteServer } from "vite";
import { createApp } from "./app";
import { loadMiniMaxConfig } from "./config";
import { parseDbml } from "./dbml";
import { analyzeWithMiniMax } from "./minimax";
import { loadTwins } from "./twins";
import {
  draftWithFallback,
  runTwinWithHermes,
  type TwinRunResult
} from "./hermes";
import type { TwinConfig } from "./twins";

const root = process.cwd();
const model = parseDbml(
  await readFile(resolve(root, "data/xiwu-er-model.dbml"), "utf8")
);
const config = loadMiniMaxConfig();
const twins = await loadTwins(resolve(root, "twins"));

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

async function runTwin(
  twin: TwinConfig,
  input: string
): Promise<TwinRunResult> {
  try {
    return await runTwinWithHermes(twin, input);
  } catch (error) {
    console.warn(
      `[twin:${twin.id}] hermes 不可用，降级 MiniMax: ${
        error instanceof Error ? error.message : "unknown"
      }`
    );
    const apiKey =
      process.env.MINIMAX_CN_API_KEY ?? config.apiKey;
    const skillText = await readSkillText(twin.skill);
    return await draftWithFallback(twin, input, { apiKey, skillText });
  }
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
  twinRunner: runTwin,
  frontendMiddleware: vite?.middlewares,
  productionAssets: isProduction ? resolve(root, "dist") : undefined
});

app.listen(port, () => {
  console.log(`罗宇锋数字分身已启动：http://localhost:${port}`);
});
