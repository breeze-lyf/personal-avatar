import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { OntologyAnalysis } from "./fallback";

interface AppendMemoryInput {
  directory: string;
  message: string;
  analysis: OntologyAnalysis;
}

export interface LatestMemory {
  timestamp: string;
  summary: string;
  entities: string[];
  mode: OntologyAnalysis["mode"];
}

const conversationHeader = `# 罗宇锋数字分身对话记忆\n\n`;
const syncHeader = `# 罗宇锋数字分身回灌日志\n\n`;

async function ensureFile(path: string, header: string): Promise<void> {
  try {
    await readFile(path, "utf8");
  } catch {
    await writeFile(path, header, "utf8");
  }
}

export async function appendMemory({
  directory,
  message,
  analysis
}: AppendMemoryInput): Promise<LatestMemory> {
  await mkdir(directory, { recursive: true });

  const conversationPath = join(directory, "conversation-memory.md");
  const syncPath = join(directory, "context-sync-log.md");
  const latestPath = join(directory, "latest-memory.json");
  await ensureFile(conversationPath, conversationHeader);
  await ensureFile(syncPath, syncHeader);

  const timestamp = new Date().toISOString();
  const agentNames = analysis.agents.map((agent) => agent.name).join("、");
  const entities = analysis.entities.join("、") || "无";

  await appendFile(
    conversationPath,
    `## ${timestamp}\n\n` +
      `- 用户任务：${message}\n` +
      `- 协作 Agent：${agentNames}\n` +
      `- 分析摘要：${analysis.summary}\n` +
      `- 涉及实体：${entities}\n` +
      `- 回灌候选：${analysis.memoryCandidate}\n` +
      `- 执行模式：${analysis.mode}\n\n`,
    "utf8"
  );

  await appendFile(
    syncPath,
    `## ${timestamp}\n\n` +
      `- 状态：已同步\n` +
      `- 模式：${analysis.mode}\n` +
      `- 新增知识：${analysis.memoryCandidate}\n` +
      `- 实体索引：${entities}\n\n`,
    "utf8"
  );

  const latest: LatestMemory = {
    timestamp,
    summary: analysis.summary,
    entities: analysis.entities,
    mode: analysis.mode
  };
  await writeFile(latestPath, JSON.stringify(latest, null, 2), "utf8");
  return latest;
}

export async function readLatestMemory(
  directory: string
): Promise<LatestMemory | null> {
  try {
    return JSON.parse(
      await readFile(join(directory, "latest-memory.json"), "utf8")
    ) as LatestMemory;
  } catch {
    return null;
  }
}
