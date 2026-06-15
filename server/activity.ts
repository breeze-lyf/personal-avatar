import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface ActivityRecord {
  timestamp?: string;
  twinId: string;
  twinName: string;
  projectId: string | null;
  projectName: string | null;
  skill: string | null;
  mode: "hermes" | "fallback" | "live" | "minimax";
  durationMs: number;
  inputSummary: string;
  outputSummary: string;
}

const header = "# 罗宇锋数字分身真实活动记录\n\n";

export async function appendActivity(
  directory: string,
  activity: ActivityRecord
): Promise<Required<ActivityRecord>> {
  await mkdir(directory, { recursive: true });
  const record = {
    ...activity,
    timestamp: activity.timestamp ?? new Date().toISOString()
  } as Required<ActivityRecord>;
  const markdownPath = join(directory, "activity-log.md");
  try {
    await readFile(markdownPath, "utf8");
  } catch {
    await writeFile(markdownPath, header, "utf8");
  }
  await appendFile(
    markdownPath,
    `## ${record.timestamp}\n\n` +
      `- 分身：${record.twinName} (${record.twinId})\n` +
      `- 项目：${record.projectName ?? "未选择项目"}\n` +
      `- Skill：${record.skill ?? "无"}\n` +
      `- 运行模式：${record.mode}\n` +
      `- 执行耗时：${record.durationMs}ms\n` +
      `- 输入摘要：${record.inputSummary}\n` +
      `- 输出摘要：${record.outputSummary}\n\n`,
    "utf8"
  );
  await writeFile(
    join(directory, "latest-activity.json"),
    JSON.stringify(record, null, 2),
    "utf8"
  );
  return record;
}

export async function readLatestActivity(
  directory: string
): Promise<Required<ActivityRecord> | null> {
  try {
    return JSON.parse(
      await readFile(join(directory, "latest-activity.json"), "utf8")
    ) as Required<ActivityRecord>;
  } catch {
    return null;
  }
}
