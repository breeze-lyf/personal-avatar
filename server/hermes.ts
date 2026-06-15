import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TwinConfig } from "./twins";

export interface TwinArtifact {
  name: string;
  mimeType: string;
  size: number;
  contentBase64: string;
}

export interface TwinRunResult {
  text: string;
  mode: "hermes" | "fallback" | "minimax";
  artifacts?: TwinArtifact[];
}

export function cleanModelOutput(value: string): string {
  return value
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^\s*<\/?think>\s*/gim, "")
    .trim();
}

interface HermesOptions {
  spawnFn?: typeof spawn;
  timeoutMs?: number;
  hermesPath?: string;
  skillText?: string;
}

function buildPrompt(
  twin: TwinConfig,
  materialPath: string,
  skillPath: string | null,
  outputPath: string
): string {
  return (
    `用户提供的材料在文件 ${materialPath}。` +
    (skillPath
      ? `工作流方法在文件 ${skillPath}，请先完整读取并严格执行。`
      : "") +
    `当前分身是 ${twin.name}，定位是：${twin.tagline}。\n` +
    `分身 Prompt：${twin.intro}\n\n` +
    `请把这次任务当作当前分身的一次对话回复。` +
    `必须优先遵守该分身的 Prompt、Skill 与附件上下文。` +
    `这是非交互一次性任务，不要反问、不要请求补充材料、不要停下来等待确认。` +
    `如果用户要求生成 PDF、Word、Excel、图片或其他文件，必须把文件写入 ${outputPath} 目录。` +
    `可以同时在回复正文中简要说明生成了哪些文件。` +
    `不要把文件写到 ${outputPath} 以外的位置。` +
    `如果资料不足，可以基于上下文做合理假设，并明确列出待确认事项。`
  );
}

export async function runTwinWithHermes(
  twin: TwinConfig,
  input: string,
  options: HermesOptions = {}
): Promise<TwinRunResult> {
  const {
    spawnFn = spawn,
    timeoutMs = 600000,
    hermesPath = process.env.HERMES_PATH ?? "hermes",
    skillText = ""
  } = options;

  const workDir = await mkdtemp(join(tmpdir(), `twin-${twin.id}-`));
  const materialPath = join(workDir, "material.txt");
  const outputPath = join(workDir, "outputs");
  await mkdir(outputPath, { recursive: true });
  await writeFile(materialPath, input, "utf8");
  const skillPath = skillText ? join(workDir, "skill.md") : null;
  if (skillPath) await writeFile(skillPath, skillText, "utf8");

  const prompt = buildPrompt(twin, materialPath, skillPath, outputPath);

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
      void collectArtifacts(outputPath)
        .then((artifacts) => {
          const text =
            cleanModelOutput(stdout) ||
            (artifacts.length
              ? `Hermes 已生成 ${artifacts.length} 个文件。`
              : "");
          if (code !== 0 || !text) {
            reject(
              new Error(
                `hermes failed (code ${code}): ${stderr.trim() || "no output"}`
              )
            );
            return;
          }
          resolve({ text, mode: "hermes", artifacts });
        })
        .catch(reject);
    });
  });
}

async function collectArtifacts(directory: string): Promise<TwinArtifact[]> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => []
  );
  const artifacts: TwinArtifact[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const path = join(directory, entry.name);
    const fileStat = await stat(path);
    if (fileStat.size > 20 * 1024 * 1024) continue;
    const bytes = await readFile(path);
    artifacts.push({
      name: entry.name,
      mimeType: inferMimeType(entry.name),
      size: fileStat.size,
      contentBase64: bytes.toString("base64")
    });
  }
  return artifacts;
}

function inferMimeType(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (lower.endsWith(".xlsx")) {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  if (lower.endsWith(".pptx")) {
    return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  if (lower.endsWith(".csv")) return "text/csv";
  if (lower.endsWith(".md")) return "text/markdown";
  if (lower.endsWith(".txt")) return "text/plain";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

interface FallbackOptions {
  apiKey: string;
  apiBase: string;
  skillText: string;
  fetcher?: typeof fetch;
  model: string;
  timeoutMs?: number;
}

export async function draftWithFallback(
  twin: TwinConfig,
  input: string,
  options: FallbackOptions
): Promise<TwinRunResult> {
  const {
    apiKey,
    apiBase,
    skillText,
    fetcher = fetch,
    model,
    timeoutMs = 120000
  } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(`${apiBase.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model,
          max_tokens: 6000,
          temperature: 0.2,
          messages: [
            {
              role: "user",
              content:
                `以下是 ${twin.name} 使用的工作流 skill：\n\n${skillText}\n\n` +
                `当前分身定位：${twin.tagline}\n` +
                `当前分身 Prompt：${twin.intro}\n\n` +
                `请按该分身的 Skill、Prompt 和附件上下文回复下面这次对话。` +
                `不要反问，不要请求补充材料，直接给出可用结果。\n\n` +
                `用户消息与上下文：\n${input}`
            }
          ]
        }),
        signal: controller.signal
      });
    if (!response.ok) {
      throw new Error(`minimax fallback failed ${response.status}`);
    }
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = cleanModelOutput(
      payload.choices?.[0]?.message?.content ?? ""
    );
    if (!text) throw new Error("minimax fallback returned empty");
    return { text, mode: "fallback" };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`MiniMax 降级执行超过 ${Math.round(timeoutMs / 1000)} 秒`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
