# 数字分身平台（通用底座）+ 声明式分身

日期：2026-06-10
状态：已确认 + Hermes 链路已实测跑通，待实现
演示目标：`630冲刺index.html`（次日演示）

## 背景

现有项目是「罗宇锋数字分身」单分身工作台：React 前端 + Express 后端，Chief Agent 调度 3 个专业 Agent，MiniMax 做分析，结论回灌 `memory/`。已有目录约定：`agents/`、`skills/`、`knowledge/`、`memory/`。

本次目标：把单分身升级为**通用数字分身平台**。平台是底座，分身是声明式配置/数据。用户可在平台创建无数分身，**创建新分身不改一行平台代码**。ontology 分身、PM（AI 产品经理）分身只是同一运行时的两个实例。

## 核心抽象（关键纠正）

平台 = 通用底座（代码，写一次）。分身 = 配置 + 数据（加无数个，不碰平台代码）。

每个分身的本质是 `skill + hermes + minimax + 知识库 + 身份`。引擎对所有分身**固定为 hermes + minimax**，不做成可配置项。

```
平台底座（代码）
 ├─ 分身注册表：扫描 twins/ 目录，每个子目录 = 一个分身
 ├─ 通用运行时 runTwin(twinConfig, input)：
 │    装载该分身的 skill → hermes（minimax 驱动）执行 → 回灌该分身 memory
 ├─ 通用 API：GET /api/twins（列表）、POST /api/twins/:id/run（执行）
 └─ 通用前端：TwinRail 从 /api/twins 渲染，工作区通用

分身（配置 + 数据）
 twins/
  ├─ ontology/         twin.json + 指向本体相关 skill + 希屋知识库
  └─ product-manager/  twin.json + 指向 meeting-to-prd-workflow skill
```

`twin.json` 形如：
```json
{
  "id": "product-manager",
  "name": "AI 产品经理分身",
  "icon": "...",
  "skill": "meeting-to-prd-workflow",
  "knowledge": ["knowledge/..."],
  "inputLabel": "粘贴项目资料 + 会议纪要",
  "intro": "..."
}
```

创建第 N 个分身 = 新建 `twins/<id>/twin.json` 指定 skill + 知识库。平台自动发现并在 TwinRail 渲染。零平台代码改动。

## Hermes 链路（已实测，事实而非假设）

实测结论（2026-06-10）：

- **安装**：`hermes-agent` v0.16.0 在 PyPI 有正式包。本机网络对 GitHub 大仓库 git clone / codeload 稳定中断（卡 ~43KB），官方 `curl|bash` 安装脚本因此失败。改用 `uv tool install hermes-agent --python 3.13` 从 PyPI 装成功（pypi 链路可达）。系统 Python 3.14 超出 Hermes 的 `<3.14` 要求，uv 自带 3.13 解决。
- **非交互执行**：`hermes -z "<prompt>" --yolo --cli` 单次执行并把最终响应打到 stdout。这是 web 子进程驱动的接口。
- **MiniMax 内置**：Hermes 内置 `minimax-cn` provider，`base_url=https://api.minimaxi.com/anthropic`（anthropic_messages API），默认模型 **MiniMax-M3**。零适配。配置：`hermes config set model "minimax-cn:MiniMax-M3"`，key 写 `~/.hermes/.env` 的 `MINIMAX_CN_API_KEY`。
- **坑**：凭据池里若同时有国际版 `MINIMAX_API_KEY`（指向 api.minimax.io），用中国版 key 会 401 干扰，导致 "no final response"。只保留 `MINIMAX_CN_API_KEY` 即解决。
- **skill 装载**：Hermes skill 格式兼容 agentskills.io，与 `meeting-to-prd-workflow/SKILL.md` 同格式。把 skill 目录拷到 `~/.hermes/skills/<name>/` 即被发现并 enabled（`hermes skills list` 确认）。
- **端到端验证通过**：一段门店巡检会议纪要 → Hermes 装载 meeting-to-prd-workflow + M3 → 生成高质量 Demo 版 PRD（三段式闭环、8 个宜搭页面、字段联动、健康度计算口径、讲解路径、待确认事项），完全遵守 skill 的 Demo 模式约束。

## 架构

现有 React + Express 单体不变。

### 后端

- `server/twins.ts`：扫描 `twins/` 目录，读每个 `twin.json`，构建分身注册表。
- `server/hermes.ts`：通用 Hermes 运行时。`runTwin(twin, input)`：把 input 写临时工作目录 → `spawn('hermes', ['-z', prompt, '--yolo', '--cli'])`（prompt 引用该分身 skill + 输入文件）→ 捕获 stdout → 返回文本。带超时。
- 通用 API：`GET /api/twins`、`POST /api/twins/:id/run`（body `{ input }`）。回灌该分身 memory。
- **降级保障**：Hermes 不可用/超时 → fallback（直接调 minimaxi anthropic 端点 + skill 全文注入）。现场绝不空白。

### 前端

- `TwinRail`（左侧分身边栏）：从 `/api/twins` 渲染，列出所有分身，切换。
- 通用工作区：输入区（label 来自 twin.json）+ 输出渲染区。ontology 分身额外保留现有图谱工作台视图（按分身 kind 选视图）。
- Header 显示当前分身名。

### 记忆回灌

每个分身回灌到自己的 memory 空间（`twins/<id>/memory/` 或 `memory/<id>/`），保持「记忆负责演进」叙事。

## 迁移：现有 ontology 分身

现有 ontology 分身（写死的 `analyzeWithMiniMax` + 图谱）改造为 `twins/ontology/` 配置 + 通用运行时的一个实例。图谱视图作为该分身的专属视图保留。这样验证「平台底座 + 声明式分身」抽象在已有分身上也成立，不是只为 PM 分身造的特例。

## 测试

沿用 vitest：
- `server/twins.ts`：分身注册表扫描、twin.json 解析。
- `server/hermes.ts`：运行时调用（mock spawn）、降级 fallback。
- API：`GET /api/twins`、`POST /api/twins/:id/run`（同 `tests/api.test.ts` 风格）。

## 执行顺序

1. ~~验证 Hermes~~（已完成，链路实测跑通）。
2. 后端：分身注册表 + 通用 Hermes 运行时 + 通用 API（带降级网）。
3. 迁移 ontology 分身为配置实例；新增 product-manager 分身配置。
4. 前端：TwinRail + 通用工作区（ontology 保留图谱视图）。
5. 端到端跑通 + 测试。

## 风险

- Hermes 一次 PRD 生成是完整 agent 任务，实测耗时 1-3 分钟。演示时前端要有进度态，且 `/api/twins/:id/run` 超时要足够长（建议 240s+）。降级路是兜底。
- 演示时间紧。范围严格控制在「平台底座 + 两个声明式分身（ontology 迁移 + PM 新增）」，不扩展更多分身。
- Hermes 凭据池 401 干扰坑已知，部署时确保只配 `MINIMAX_CN_API_KEY`。
