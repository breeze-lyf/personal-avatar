import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface TwinConfig {
  id: string;
  name: string;
  tagline: string;
  view: "graph" | "document" | "news";
  skill: string | null;
  inputLabel: string;
  intro: string;
  actionLabel: string;
  outputLabel: string;
  agents: Array<{
    id: string;
    name: string;
    role: string;
  }>;
  stages: string[];
  documentCount?: number;
}

export interface CreateTwinInput {
  name: string;
  tagline: string;
  prompt: string;
  skillFile?: {
    name: string;
    contentBase64: string;
  } | null;
  documents?: Array<{
    name: string;
    contentBase64: string;
  }>;
}

function isTwinConfig(value: unknown): value is TwinConfig {
  if (!value || typeof value !== "object") return false;
  const twin = value as Partial<TwinConfig>;
  return (
    typeof twin.id === "string" &&
    typeof twin.name === "string" &&
    typeof twin.tagline === "string" &&
    (twin.view === "graph" || twin.view === "document" || twin.view === "news") &&
    (typeof twin.skill === "string" || twin.skill === null) &&
    typeof twin.inputLabel === "string" &&
    typeof twin.intro === "string" &&
    typeof twin.actionLabel === "string" &&
    typeof twin.outputLabel === "string" &&
    Array.isArray(twin.agents) &&
    twin.agents.every(
      (agent) =>
        typeof agent?.id === "string" &&
        typeof agent.name === "string" &&
        typeof agent.role === "string"
    ) &&
    Array.isArray(twin.stages) &&
    twin.stages.every((stage) => typeof stage === "string") &&
    (typeof twin.documentCount === "number" ||
      typeof twin.documentCount === "undefined")
  );
}

export async function loadTwins(directory: string): Promise<TwinConfig[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const twins: TwinConfig[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const raw = await readFile(
        join(directory, entry.name, "twin.json"),
        "utf8"
      );
      const config = JSON.parse(raw) as unknown;
      if (isTwinConfig(config)) twins.push(config);
    } catch {
      continue;
    }
  }
  return twins.sort((a, b) => a.id.localeCompare(b.id));
}

export async function createTwinFromUpload({
  input,
  twinsDirectory,
  skillsDirectory,
  uploadsDirectory
}: {
  input: CreateTwinInput;
  twinsDirectory: string;
  skillsDirectory: string;
  uploadsDirectory: string;
}): Promise<TwinConfig> {
  const name = input.name.trim();
  const tagline = input.tagline.trim();
  const prompt = input.prompt.trim();
  if (!name || !tagline || !prompt) {
    throw new Error("分身名称、定位和 Prompt 不能为空。");
  }

  const id = slugify(name);
  const twinDirectory = join(twinsDirectory, id);
  const skillDirectory = join(skillsDirectory, id);
  const uploadDirectory = join(uploadsDirectory, id);
  await mkdir(twinDirectory, { recursive: true });
  await mkdir(skillDirectory, { recursive: true });
  await mkdir(uploadDirectory, { recursive: true });

  const skillText = input.skillFile
    ? decodeBase64Text(input.skillFile.contentBase64)
    : [
        `# ${name} Skill`,
        "",
        "## 分身定位",
        tagline,
        "",
        "## 执行 Prompt",
        prompt
      ].join("\n");
  await writeFile(join(skillDirectory, "SKILL.md"), skillText, "utf8");

  for (const document of input.documents ?? []) {
    if (!document.name || !document.contentBase64) continue;
    await writeFile(
      join(uploadDirectory, sanitizeFileName(document.name)),
      Buffer.from(document.contentBase64, "base64")
    );
  }

  const config: TwinConfig = {
    id,
    name,
    tagline,
    view: "document",
    skill: id,
    inputLabel: "输入任务材料",
    intro: prompt,
    actionLabel: "启动分身",
    outputLabel: "分身输出",
    agents: [
      { id: "chief", name: "Chief Agent", role: "理解目标、拆解任务与汇总输出" },
      { id: "skill", name: "Skill Agent", role: "执行上传 Skill 与 Prompt" },
      { id: "knowledge", name: "资料 Agent", role: "读取上传文档并形成上下文" },
      { id: "review", name: "审校 Agent", role: "检查输出口径与可演示性" }
    ],
    stages: ["读取 Prompt", "装载 Skill", "读取文档", "生成输出"],
    documentCount: (input.documents ?? []).filter(
      (document) => document.name && document.contentBase64
    ).length
  };
  await writeFile(
    join(twinDirectory, "twin.json"),
    `${JSON.stringify(config, null, 2)}\n`,
    "utf8"
  );
  return config;
}

export async function updateTwinFromUpload({
  id,
  input,
  existing,
  twinsDirectory,
  skillsDirectory,
  uploadsDirectory
}: {
  id: string;
  input: CreateTwinInput;
  existing: TwinConfig;
  twinsDirectory: string;
  skillsDirectory: string;
  uploadsDirectory: string;
}): Promise<TwinConfig> {
  const name = input.name.trim();
  const tagline = input.tagline.trim();
  const prompt = input.prompt.trim();
  if (!name || !tagline || !prompt) {
    throw new Error("分身名称、定位和 Prompt 不能为空。");
  }

  const skillId = existing.skill ?? (input.skillFile ? id : null);
  const twinDirectory = join(twinsDirectory, id);
  const skillDirectory = join(skillsDirectory, skillId ?? id);
  const uploadDirectory = join(uploadsDirectory, skillId ?? id);
  await mkdir(twinDirectory, { recursive: true });
  await mkdir(uploadDirectory, { recursive: true });

  if (input.skillFile) {
    await mkdir(skillDirectory, { recursive: true });
    await writeFile(
      join(skillDirectory, "SKILL.md"),
      decodeBase64Text(input.skillFile.contentBase64),
      "utf8"
    );
  }

  for (const document of input.documents ?? []) {
    if (!document.name || !document.contentBase64) continue;
    await writeFile(
      join(uploadDirectory, sanitizeFileName(document.name)),
      Buffer.from(document.contentBase64, "base64")
    );
  }

  const documents = await readdir(uploadDirectory, {
    withFileTypes: true
  }).catch(() => []);
  const config: TwinConfig = {
    ...existing,
    id,
    name,
    tagline,
    skill: skillId,
    intro: prompt,
    documentCount: documents.filter((entry) => entry.isFile()).length
  };
  await writeFile(
    join(twinDirectory, "twin.json"),
    `${JSON.stringify(config, null, 2)}\n`,
    "utf8"
  );
  return config;
}

function slugify(value: string): string {
  const ascii = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii || `twin-${Date.now()}`;
}

function sanitizeFileName(value: string): string {
  return value.replace(/[/:\\]/g, "_").replace(/\.\.+/g, ".").slice(0, 120);
}

function decodeBase64Text(value: string): string {
  return Buffer.from(value, "base64").toString("utf8");
}
