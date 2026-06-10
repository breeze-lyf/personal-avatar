# 数字分身平台（通用底座 + 声明式分身）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把单分身工作台升级为通用数字分身平台：平台是底座，分身是声明式配置（`twins/<id>/twin.json`），新增分身不改平台代码；新增一个由 Hermes + MiniMax M3 驱动的 AI 产品经理分身，从粘贴的会议纪要生成 Demo 版 PRD。

**Architecture:** 后端新增分身注册表（扫描 `twins/` 目录）+ 通用 Hermes 运行时（`spawn hermes -z ... --yolo --cli` 装载分身 skill）+ 通用 API（`GET /api/twins`、`POST /api/twins/:id/run`），带降级网（Hermes 失败时直调 MiniMax anthropic 端点）。现有 ontology 分身的图谱视图与 `/api/analyze` 保持不动，仅注册进分身列表。前端新增左侧 `TwinRail` 切换分身，PM 分身用通用输入/输出工作区。

**Tech Stack:** TypeScript, Express 5, React 19, Vite, Vitest, supertest；Hermes Agent v0.16.0（`~/.local/bin/hermes`），MiniMax-M3（`minimax-cn` provider）。

---

## 前置事实（已实测，勿重复验证）

- `hermes` v0.16.0 在 `~/.local/bin/hermes`，配置 `minimax-cn:MiniMax-M3`，`meeting-to-prd-workflow` skill 已装入 `~/.hermes/skills/`。
- 非交互调用：`hermes -z "<prompt>" --yolo --cli`，最终响应打到 stdout。
- 降级直调端点：`POST https://api.minimaxi.com/anthropic/v1/messages`，header `x-api-key`、`anthropic-version: 2023-06-01`，body `{model:"MiniMax-M3", max_tokens, messages:[...]}`，key 取 `MINIMAX_CN_API_KEY`（与现有 `MINIMAX_API_KEY` 同值）。
- 现有后端依赖注入风格见 `server/app.ts` 的 `createApp({ model, memoryDirectory, analyzer })`。

## File Structure

- Create `twins/ontology/twin.json` — ontology 分身声明（图谱型，view=graph）。
- Create `twins/product-manager/twin.json` — PM 分身声明（skill=meeting-to-prd-workflow，view=document）。
- Create `server/twins.ts` — 分身注册表：扫描 `twins/` 读 `twin.json`，导出 `loadTwins(dir)` 与 `TwinConfig` 类型。
- Create `server/hermes.ts` — 通用运行时：`runTwinWithHermes(twin, input, opts)` spawn hermes；`draftWithFallback(...)` 直调 MiniMax。
- Modify `server/app.ts` — 新增 `twins` 依赖、`GET /api/twins`、`POST /api/twins/:id/run`。
- Modify `server/index.ts` — 装配 twins 与 runner 注入 createApp。
- Create `tests/twins.test.ts` — 注册表扫描测试。
- Create `tests/twin-run.test.ts` — `/api/twins`、`/api/twins/:id/run` API 测试（注入 mock runner）。
- Modify `src/types.ts` — 新增 `TwinSummary`、`TwinRunResponse` 类型。
- Modify `src/api.ts` — 新增 `fetchTwins()`、`runTwin()`。
- Create `src/components/TwinRail.tsx` — 左侧分身边栏。
- Create `src/components/TwinWorkspace.tsx` — PM 分身通用输入/输出工作区。
- Modify `src/App.tsx` — 引入 TwinRail + 分身切换状态，PM 分身渲染 TwinWorkspace，ontology 分身渲染现有图谱。

---

## Task 1: 分身配置文件（声明式分身）

**Files:**
- Create: `twins/ontology/twin.json`
- Create: `twins/product-manager/twin.json`

- [ ] **Step 1: 写 ontology 分身配置**

Create `twins/ontology/twin.json`:

```json
{
  "id": "ontology",
  "name": "本体分身",
  "tagline": "本体图谱与语义建模",
  "view": "graph",
  "skill": null,
  "inputLabel": "输入需要分身处理的任务",
  "intro": "以本体为认知骨架，分析业务对象、图谱关系与语义口径。"
}
```

- [ ] **Step 2: 写 PM 分身配置**

Create `twins/product-manager/twin.json`:

```json
{
  "id": "product-manager",
  "name": "AI 产品经理分身",
  "tagline": "会议纪要到 PRD",
  "view": "document",
  "skill": "meeting-to-prd-workflow",
  "inputLabel": "粘贴项目资料 + 会议纪要",
  "intro": "装载 meeting-to-prd-workflow skill，由 Hermes + MiniMax M3 驱动，从材料生成 Demo 版 PRD。"
}
```

- [ ] **Step 3: Commit**

```bash
git add twins/ontology/twin.json twins/product-manager/twin.json
git commit -m "feat: 声明两个数字分身配置"
```

---

## Task 2: 分身注册表 `server/twins.ts`

**Files:**
- Create: `server/twins.ts`
- Test: `tests/twins.test.ts`

- [ ] **Step 1: 写失败测试**

Create `tests/twins.test.ts`:

```ts
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadTwins } from "../server/twins";

async function seedTwin(root: string, id: string, body: Record<string, unknown>) {
  const dir = join(root, id);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "twin.json"), JSON.stringify(body), "utf8");
}

describe("twin registry", () => {
  it("loads every twin.json under the directory", async () => {
    const root = await mkdtemp(join(tmpdir(), "twins-"));
    await seedTwin(root, "ontology", {
      id: "ontology",
      name: "本体分身",
      tagline: "图谱",
      view: "graph",
      skill: null,
      inputLabel: "输入任务",
      intro: "x"
    });
    await seedTwin(root, "product-manager", {
      id: "product-manager",
      name: "AI 产品经理分身",
      tagline: "PRD",
      view: "document",
      skill: "meeting-to-prd-workflow",
      inputLabel: "粘贴材料",
      intro: "y"
    });

    const twins = await loadTwins(root);

    expect(twins).toHaveLength(2);
    const pm = twins.find((t) => t.id === "product-manager");
    expect(pm?.skill).toBe("meeting-to-prd-workflow");
    expect(pm?.view).toBe("document");
  });

  it("ignores directories without twin.json", async () => {
    const root = await mkdtemp(join(tmpdir(), "twins-"));
    await mkdir(join(root, "empty"), { recursive: true });
    await seedTwin(root, "ontology", {
      id: "ontology",
      name: "本体分身",
      tagline: "图谱",
      view: "graph",
      skill: null,
      inputLabel: "输入任务",
      intro: "x"
    });

    const twins = await loadTwins(root);

    expect(twins).toHaveLength(1);
    expect(twins[0].id).toBe("ontology");
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/twins.test.ts`
Expected: FAIL，找不到 `../server/twins` 模块。

- [ ] **Step 3: 实现 `server/twins.ts`**

Create `server/twins.ts`:

```ts
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export interface TwinConfig {
  id: string;
  name: string;
  tagline: string;
  view: "graph" | "document";
  skill: string | null;
  inputLabel: string;
  intro: string;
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
      twins.push(JSON.parse(raw) as TwinConfig);
    } catch {
      continue;
    }
  }
  return twins.sort((a, b) => a.id.localeCompare(b.id));
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/twins.test.ts`
Expected: PASS（2 个测试）。

- [ ] **Step 5: Commit**

```bash
git add server/twins.ts tests/twins.test.ts
git commit -m "feat: 扫描 twins 目录构建分身注册表"
```

---

## Task 3: 通用 Hermes 运行时 + 降级 `server/hermes.ts`

**Files:**
- Create: `server/hermes.ts`
- Test: `tests/hermes.test.ts`

注：`runTwinWithHermes` 注入 `spawnFn` 便于测试；`draftWithFallback` 注入 `fetcher`。两者都返回 `{ text: string; mode: "hermes" | "fallback" }`。

- [ ] **Step 1: 写失败测试**

Create `tests/hermes.test.ts`:

```ts
import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { draftWithFallback, runTwinWithHermes } from "../server/hermes";
import type { TwinConfig } from "../server/twins";

const pmTwin: TwinConfig = {
  id: "product-manager",
  name: "AI 产品经理分身",
  tagline: "PRD",
  view: "document",
  skill: "meeting-to-prd-workflow",
  inputLabel: "粘贴材料",
  intro: "y"
};

function fakeSpawn(stdout: string, code: number) {
  return () => {
    const child = new EventEmitter() as EventEmitter & {
      stdout: EventEmitter;
      stderr: EventEmitter;
    };
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    queueMicrotask(() => {
      child.stdout.emit("data", Buffer.from(stdout));
      child.emit("close", code);
    });
    return child;
  };
}

describe("hermes runtime", () => {
  it("returns hermes stdout text on success", async () => {
    const result = await runTwinWithHermes(pmTwin, "会议纪要内容", {
      spawnFn: fakeSpawn("# PRD 正文\n生成成功", 0) as never,
      timeoutMs: 1000
    });
    expect(result.mode).toBe("hermes");
    expect(result.text).toContain("PRD 正文");
  });

  it("throws when hermes exits non-zero", async () => {
    await expect(
      runTwinWithHermes(pmTwin, "x", {
        spawnFn: fakeSpawn("", 1) as never,
        timeoutMs: 1000
      })
    ).rejects.toThrow();
  });

  it("draftWithFallback calls minimax anthropic endpoint and extracts text", async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({ content: [{ type: "text", text: "降级 PRD" }] }),
        { status: 200 }
      )
    );
    const result = await draftWithFallback(pmTwin, "材料", {
      apiKey: "k",
      skillText: "skill 全文",
      fetcher: fetcher as never
    });
    expect(result.mode).toBe("fallback");
    expect(result.text).toBe("降级 PRD");
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/hermes.test.ts`
Expected: FAIL，找不到 `../server/hermes`。

- [ ] **Step 3: 实现 `server/hermes.ts`**

Create `server/hermes.ts`:

```ts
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
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/hermes.test.ts`
Expected: PASS（3 个测试）。

- [ ] **Step 5: Commit**

```bash
git add server/hermes.ts tests/hermes.test.ts
git commit -m "feat: 通用 Hermes 运行时与 MiniMax 降级"
```

---

## Task 4: 平台 API `GET /api/twins` + `POST /api/twins/:id/run`

**Files:**
- Modify: `server/app.ts`
- Test: `tests/twin-run.test.ts`

注：`createApp` 新增可选依赖 `twins: TwinConfig[]` 与 `twinRunner: (twin, input) => Promise<TwinRunResult>`，保持现有 ontology 依赖不变（向后兼容，现有测试不受影响）。

- [ ] **Step 1: 写失败测试**

Create `tests/twin-run.test.ts`:

```ts
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { parseDbml } from "../server/dbml";
import { createFallbackAnalysis } from "../server/fallback";
import type { TwinConfig } from "../server/twins";

const source = `
Project demo {}
Table customer { customer_id varchar [pk, note: "客户ID"] }
`;

const twins: TwinConfig[] = [
  {
    id: "product-manager",
    name: "AI 产品经理分身",
    tagline: "PRD",
    view: "document",
    skill: "meeting-to-prd-workflow",
    inputLabel: "粘贴材料",
    intro: "y"
  }
];

async function buildApp() {
  const memoryDirectory = await mkdtemp(join(tmpdir(), "twin-run-"));
  const model = parseDbml(source);
  return createApp({
    model,
    memoryDirectory,
    analyzer: async (message) => createFallbackAnalysis(message, model),
    twins,
    twinRunner: async (twin, input) => ({
      text: `PRD for ${twin.id}: ${input}`,
      mode: "hermes"
    })
  });
}

describe("twin platform API", () => {
  it("lists registered twins", async () => {
    const app = await buildApp();
    const response = await request(app).get("/api/twins").expect(200);
    expect(response.body.twins).toHaveLength(1);
    expect(response.body.twins[0].id).toBe("product-manager");
  });

  it("runs a twin and returns its output", async () => {
    const app = await buildApp();
    const response = await request(app)
      .post("/api/twins/product-manager/run")
      .send({ input: "门店巡检纪要" })
      .expect(200);
    expect(response.body.mode).toBe("hermes");
    expect(response.body.text).toContain("门店巡检纪要");
  });

  it("rejects empty input", async () => {
    const app = await buildApp();
    await request(app)
      .post("/api/twins/product-manager/run")
      .send({ input: "" })
      .expect(400);
  });

  it("returns 404 for unknown twin", async () => {
    const app = await buildApp();
    await request(app)
      .post("/api/twins/ghost/run")
      .send({ input: "x" })
      .expect(404);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/twin-run.test.ts`
Expected: FAIL，`createApp` 不接受 `twins`/`twinRunner`，路由 404。

- [ ] **Step 3: 修改 `server/app.ts`**

在 `server/app.ts` 顶部 import 区加：

```ts
import type { TwinConfig } from "./twins";
import type { TwinRunResult } from "./hermes";
```

把 `AppDependencies` 接口改为（新增两个可选字段）：

```ts
interface AppDependencies {
  model: OntologyModel;
  memoryDirectory: string;
  analyzer: (message: string) => Promise<OntologyAnalysis>;
  twins?: TwinConfig[];
  twinRunner?: (twin: TwinConfig, input: string) => Promise<TwinRunResult>;
  frontendMiddleware?: RequestHandler;
  productionAssets?: string;
}
```

把 `createApp` 解构参数加上 `twins = []`、`twinRunner`：

```ts
export function createApp({
  model,
  memoryDirectory,
  analyzer,
  twins = [],
  twinRunner,
  frontendMiddleware,
  productionAssets
}: AppDependencies): Express {
```

在现有 `app.post("/api/analyze", ...)` 之后、`if (frontendMiddleware)` 之前插入：

```ts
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
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/twin-run.test.ts`
Expected: PASS（4 个测试）。

- [ ] **Step 5: 跑全量测试确认无回归**

Run: `npx vitest run`
Expected: 所有现有测试 + 新测试 PASS。

- [ ] **Step 6: Commit**

```bash
git add server/app.ts tests/twin-run.test.ts
git commit -m "feat: 平台分身列表与执行 API"
```

---

## Task 5: 装配运行时（带降级）`server/index.ts`

**Files:**
- Modify: `server/index.ts`

注：runner 先试 Hermes，失败则降级直调 MiniMax。读取 skill 全文供降级用。

- [ ] **Step 1: 修改 `server/index.ts`**

在 `server/index.ts` 顶部 import 区补：

```ts
import { loadTwins } from "./twins";
import {
  draftWithFallback,
  runTwinWithHermes,
  type TwinRunResult
} from "./hermes";
import type { TwinConfig } from "./twins";
```

在 `const config = loadMiniMaxConfig();` 之后加载分身与 skill 全文：

```ts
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
```

在 `createApp({ ... })` 调用中，把 `analyzer` 那一项之后加上 `twins` 与 `twinRunner`：

```ts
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
```

注：`readFile` 已在 `server/index.ts` 顶部从 `node:fs/promises` import，无需重复。

- [ ] **Step 2: 启动服务手动验证 API**

Run（确保 PATH 含 hermes）:

```bash
export PATH="$HOME/.local/bin:$PATH"
cd /Users/breeze/Dev/luoyufeng-ontology-twin
npm run dev &
sleep 4
curl -s http://localhost:8787/api/twins | head -c 400
```

Expected: 返回 `{"twins":[{"id":"ontology",...},{"id":"product-manager",...}]}`。

- [ ] **Step 3: Commit**

```bash
git add server/index.ts
git commit -m "feat: 装配通用分身运行时与降级"
```

---

## Task 6: 前端类型与 API 客户端

**Files:**
- Modify: `src/types.ts`
- Modify: `src/api.ts`

- [ ] **Step 1: 在 `src/types.ts` 末尾追加类型**

```ts
export interface TwinSummary {
  id: string;
  name: string;
  tagline: string;
  view: "graph" | "document";
  skill: string | null;
  inputLabel: string;
  intro: string;
}

export interface TwinRunResponse {
  text: string;
  mode: "hermes" | "fallback";
}
```

- [ ] **Step 2: 在 `src/api.ts` 追加客户端函数**

在 import 行改为：

```ts
import type {
  AnalyzeResponse,
  ProjectResponse,
  TwinRunResponse,
  TwinSummary
} from "./types";
```

文件末尾追加：

```ts
export function fetchTwins(): Promise<{ twins: TwinSummary[] }> {
  return requestJson<{ twins: TwinSummary[] }>("/api/twins");
}

export function runTwin(
  id: string,
  input: string
): Promise<TwinRunResponse> {
  return requestJson<TwinRunResponse>(`/api/twins/${id}/run`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ input })
  });
}
```

- [ ] **Step 3: 类型检查**

Run: `npx tsc --noEmit`
Expected: 无错误。

- [ ] **Step 4: Commit**

```bash
git add src/types.ts src/api.ts
git commit -m "feat: 前端分身类型与 API 客户端"
```

---

## Task 7: 左侧分身边栏 `TwinRail`

**Files:**
- Create: `src/components/TwinRail.tsx`

- [ ] **Step 1: 实现 `src/components/TwinRail.tsx`**

```tsx
import type { TwinSummary } from "../types";

interface TwinRailProps {
  twins: TwinSummary[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function TwinRail({ twins, activeId, onSelect }: TwinRailProps) {
  return (
    <nav className="twin-rail" aria-label="分身切换">
      <div className="twin-rail-title">分身</div>
      {twins.map((twin) => (
        <button
          key={twin.id}
          type="button"
          className={`twin-rail-item${
            twin.id === activeId ? " active" : ""
          }`}
          onClick={() => onSelect(twin.id)}
        >
          <strong>{twin.name}</strong>
          <span>{twin.tagline}</span>
        </button>
      ))}
    </nav>
  );
}
```

- [ ] **Step 2: 在 `src/styles.css` 末尾追加样式**

```css
.twin-rail {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 12px;
  border-right: 1px solid var(--border, #232733);
  min-width: 180px;
}
.twin-rail-title {
  font-size: 12px;
  opacity: 0.6;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.twin-rail-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.twin-rail-item:hover {
  background: rgba(255, 255, 255, 0.04);
}
.twin-rail-item.active {
  border-color: var(--accent, #5b8cff);
  background: rgba(91, 140, 255, 0.12);
}
.twin-rail-item span {
  font-size: 12px;
  opacity: 0.65;
}
```

- [ ] **Step 3: 类型检查**

Run: `npx tsc --noEmit`
Expected: 无错误。

- [ ] **Step 4: Commit**

```bash
git add src/components/TwinRail.tsx src/styles.css
git commit -m "feat: 左侧分身切换边栏"
```

---

## Task 8: PM 分身工作区 `TwinWorkspace`

**Files:**
- Create: `src/components/TwinWorkspace.tsx`

- [ ] **Step 1: 实现 `src/components/TwinWorkspace.tsx`**

```tsx
import { useState } from "react";
import { runTwin } from "../api";
import type { TwinSummary } from "../types";

interface TwinWorkspaceProps {
  twin: TwinSummary;
}

export function TwinWorkspace({ twin }: TwinWorkspaceProps) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [mode, setMode] = useState<"hermes" | "fallback" | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    setOutput("");
    setMode("");
    try {
      const result = await runTwin(twin.id, input.trim());
      setOutput(result.text);
      setMode(result.mode);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "分身执行失败"
      );
    } finally {
      setLoading(false);
    }
  };

  const exportMarkdown = () => {
    const blob = new Blob([output], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${twin.id}-prd.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="twin-workspace">
      <div className="twin-workspace-intro">{twin.intro}</div>
      <div className="twin-workspace-grid">
        <div className="twin-input-pane">
          <label htmlFor="twin-input">{twin.inputLabel}</label>
          <textarea
            id="twin-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="在此粘贴会议纪要、项目资料..."
            rows={18}
          />
          <button type="button" onClick={submit} disabled={loading}>
            {loading ? "分身执行中（约 1-3 分钟）..." : "生成 PRD"}
          </button>
          {error && <p className="twin-error">{error}</p>}
        </div>
        <div className="twin-output-pane">
          <div className="twin-output-head">
            <span>PRD 输出</span>
            {mode && (
              <span className="twin-mode-tag">
                {mode === "hermes" ? "Hermes · MiniMax M3" : "降级 · MiniMax"}
              </span>
            )}
            {output && (
              <button type="button" onClick={exportMarkdown}>
                导出 Markdown
              </button>
            )}
          </div>
          <pre className="twin-output-body">
            {output || "等待生成..."}
          </pre>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: 在 `src/styles.css` 末尾追加样式**

```css
.twin-workspace {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  flex: 1;
  min-width: 0;
}
.twin-workspace-intro {
  opacity: 0.75;
  font-size: 14px;
}
.twin-workspace-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  min-height: 0;
}
.twin-input-pane,
.twin-output-pane {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.twin-input-pane textarea {
  width: 100%;
  resize: vertical;
  border-radius: 10px;
  border: 1px solid var(--border, #232733);
  background: rgba(0, 0, 0, 0.2);
  color: inherit;
  padding: 12px;
  font-family: inherit;
}
.twin-input-pane button,
.twin-output-head button {
  align-self: flex-start;
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid var(--accent, #5b8cff);
  background: rgba(91, 140, 255, 0.15);
  color: inherit;
  cursor: pointer;
}
.twin-input-pane button:disabled {
  opacity: 0.5;
  cursor: progress;
}
.twin-output-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.twin-mode-tag {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(91, 140, 255, 0.15);
}
.twin-output-body {
  flex: 1;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: auto;
  border-radius: 10px;
  border: 1px solid var(--border, #232733);
  background: rgba(0, 0, 0, 0.2);
  padding: 12px;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.6;
}
.twin-error {
  color: #ff6b6b;
  font-size: 13px;
}
```

- [ ] **Step 3: 类型检查**

Run: `npx tsc --noEmit`
Expected: 无错误。

- [ ] **Step 4: Commit**

```bash
git add src/components/TwinWorkspace.tsx src/styles.css
git commit -m "feat: PM 分身输入输出工作区"
```

---

## Task 9: 接入 App — 分身切换

**Files:**
- Modify: `src/App.tsx`

注：保留现有 ontology 图谱工作台。新增分身状态：ontology 分身渲染现有 dashboard，document 型分身渲染 TwinWorkspace。

- [ ] **Step 1: 修改 `src/App.tsx`**

在 import 区补：

```tsx
import { fetchTwins } from "./api";
import { TwinRail } from "./components/TwinRail";
import { TwinWorkspace } from "./components/TwinWorkspace";
import type { Analysis, ProjectResponse, TwinSummary } from "./types";
```

（把原 `import type { Analysis, ProjectResponse } from "./types";` 替换为上面含 `TwinSummary` 的版本。）

在 `export default function App()` 内、现有 `useState` 之后加：

```tsx
  const [twins, setTwins] = useState<TwinSummary[]>([]);
  const [activeTwinId, setActiveTwinId] = useState("ontology");
```

在现有 `useEffect` 内（`fetchProject().then(...)` 旁）追加加载分身：

```tsx
    fetchTwins()
      .then((data) => setTwins(data.twins))
      .catch(() => undefined);
```

把现有 `return ( <div className="app-shell"> ... )` 的主体改为：在 `<Header />` 之后、`<main className="dashboard">` 外层包一个横向容器，左侧放 TwinRail，右侧按分身切换内容。具体替换现有 `return` 块的 JSX 主体为：

```tsx
  const activeTwin = twins.find((twin) => twin.id === activeTwinId);

  return (
    <div className="app-shell">
      <Header />
      {error && <div className="error-banner">{error}</div>}
      <div className="platform-body">
        {twins.length > 0 && (
          <TwinRail
            twins={twins}
            activeId={activeTwinId}
            onSelect={setActiveTwinId}
          />
        )}
        {activeTwin?.view === "document" ? (
          <TwinWorkspace twin={activeTwin} />
        ) : (
          <main className="dashboard">
            <AgentRail
              activeAgent={activeAgent}
              latestMemory={project.memory?.summary}
            />
            <GraphWorkspace
              project={project}
              focusEntities={analysis?.entities ?? []}
              loading={loading}
            />
            <ChatPanel
              analysis={analysis}
              loading={loading}
              error={error}
              onAnalyze={runAnalysis}
            />
          </main>
        )}
      </div>
    </div>
  );
```

注：`ChatPanel` 的 props 以现有 `src/App.tsx` 中实际传入为准（保持原样，不要改动 ChatPanel 调用的 prop 名称）。打开 `src/App.tsx` 第 79-90 行确认现有 `<ChatPanel .../>` 的真实 props，原样保留。

在 `src/styles.css` 末尾追加：

```css
.platform-body {
  display: flex;
  flex: 1;
  min-height: 0;
}
```

- [ ] **Step 2: 类型检查**

Run: `npx tsc --noEmit`
Expected: 无错误。

- [ ] **Step 3: 构建确认**

Run: `npm run build`
Expected: 构建成功。

- [ ] **Step 4: 手动端到端验证**

```bash
export PATH="$HOME/.local/bin:$PATH"
cd /Users/breeze/Dev/luoyufeng-ontology-twin
npm run dev
```

浏览器打开 `http://localhost:8787`：
- 左侧 TwinRail 显示「本体分身」「AI 产品经理分身」。
- 默认显示 ontology 图谱工作台（现有功能不变）。
- 点「AI 产品经理分身」→ 切到 TwinWorkspace，粘贴一段会议纪要 → 生成 PRD（约 1-3 分钟）→ 显示模式标签与导出按钮。

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/styles.css
git commit -m "feat: 平台分身切换与 PM 工作区接入"
```

---

## Task 10: 全量验证

- [ ] **Step 1: 跑全部测试**

Run: `npx vitest run`
Expected: 全部 PASS（含原有 dbml/minimax/memory/api 测试 + 新增 twins/hermes/twin-run）。

- [ ] **Step 2: 类型与构建**

Run: `npx tsc --noEmit && npm run build`
Expected: 通过。

- [ ] **Step 3: 最终提交（如有遗漏）**

```bash
git add -A
git commit -m "chore: 多分身平台收尾" || echo "无遗漏"
```

---

## Self-Review 备注

- **Spec 覆盖**：通用底座（Task 2-5）、声明式分身（Task 1）、TwinRail（Task 7）、PM 分身 Hermes 运行时 + 降级（Task 3、5）、记忆叙事保留（ontology 现有回灌不动）、测试（Task 2/3/4）均有对应任务。
- **范围收敛决策**：spec 提到「迁移 ontology 为运行时实例」，本计划降级为「ontology 注册进分身列表但保留其专属图谱视图与 `/api/analyze`」——避免改动已验证可用的演示主线，降低明天演示回归风险。这是有意的范围控制，已在 Task 9 注释说明。
- **类型一致性**：`TwinConfig`（后端）与 `TwinSummary`（前端）字段一致；`TwinRunResult`/`TwinRunResponse` 的 `{text, mode}` 一致；`runTwin` 后端函数名与前端 API `runTwin` 同名但不同模块，无冲突。
- **降级 key**：runner 优先 `MINIMAX_CN_API_KEY`（避免 spec 记录的 401 干扰坑）。
