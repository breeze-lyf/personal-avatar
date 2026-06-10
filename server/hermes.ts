import { spawn } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TwinConfig } from "./twins";

export interface TwinRunResult {
  text: string;
  mode: "hermes" | "fallback";
}

interface HermesOptions {
  spawnFn?: typeof spawn;
  timeoutMs?: number;
  hermesPath?: string;
}

function buildPrompt(twin: TwinConfig, materialPath: string): string {
  return (
    `用户提供的材料在文件 ${materialPath}。` +
    `请使用 ${twin.skill} skill，进入 Demo 模式，` +
    `生成一份客户可读的 Demo 版 PRD：包含项目定位、演示主线、` +
    `模块闭环、宜搭页面与关键字段、讲解路径、待确认事项。` +
    `直接输出 PRD 正文，控制在合理篇幅。`
  );
}

export async function runTwinWithHermes(
  twin: TwinConfig,
  input: string,
  options: HermesOptions = {}
): Promise<TwinRunResult> {
  const {
    spawnFn = spawn,
    timeoutMs = 240000,
    hermesPath = process.env.HERMES_PATH ?? "hermes"
  } = options;

  const workDir = await mkdtemp(join(tmpdir(), `twin-${twin.id}-`));
  const materialPath = join(workDir, "material.txt");
  await writeFile(materialPath, input, "utf8");

  const prompt = buildPrompt(twin, materialPath);

  return await new Promise<TwinRunResult>((resolve, reject) => {
    const child = spawnFn(
      hermesPath,
      ["-z", prompt, "--yolo", "--cli"],
      { cwd: workDir }
    );

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("hermes timed out"));
    }, timeoutMs);

    child.stdout?.on("data", (chunk) => (stdout += chunk.toString()));
    child.stderr?.on("data", (chunk) => (stderr += chunk.toString()));
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const text = stdout.trim();
      if (code !== 0 || !text) {
        reject(
          new Error(
            `hermes failed (code ${code}): ${stderr.trim() || "no output"}`
          )
        );
        return;
      }
      resolve({ text, mode: "hermes" });
    });
  });
}

interface FallbackOptions {
  apiKey: string;
  skillText: string;
  fetcher?: typeof fetch;
  model?: string;
  timeoutMs?: number;
}

export async function draftWithFallback(
  twin: TwinConfig,
  input: string,
  options: FallbackOptions
): Promise<TwinRunResult> {
  const {
    apiKey,
    skillText,
    fetcher = fetch,
    model = "MiniMax-M3",
    timeoutMs = 60000
  } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(
      "https://api.minimaxi.com/anthropic/v1/messages",
      {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model,
          max_tokens: 4000,
          messages: [
            {
              role: "user",
              content:
                `以下是 ${twin.name} 使用的工作流 skill：\n\n${skillText}\n\n` +
                `请进入 Demo 模式，按该 skill 从下面的材料生成客户可读的 Demo 版 PRD` +
                `（项目定位、演示主线、模块闭环、宜搭页面与字段、讲解路径、待确认事项）。\n\n` +
                `材料：\n${input}`
            }
          ]
        }),
        signal: controller.signal
      }
    );
    if (!response.ok) {
      throw new Error(`minimax fallback failed ${response.status}`);
    }
    const payload = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text =
      payload.content
        ?.filter((part) => part.type === "text")
        .map((part) => part.text ?? "")
        .join("")
        .trim() ?? "";
    if (!text) throw new Error("minimax fallback returned empty");
    return { text, mode: "fallback" };
  } finally {
    clearTimeout(timer);
  }
}
