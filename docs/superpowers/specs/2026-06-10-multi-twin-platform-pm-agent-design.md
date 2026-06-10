# 多分身平台 + Hermes 驱动的 PM 分身

日期：2026-06-10
状态：已确认，待实现
演示目标：`630冲刺index.html`（次日演示）

## 背景

现有项目是「罗宇锋数字分身」单分身工作台：React 前端 + Express 后端，Chief Agent 调度 3 个专业 Agent（本体建模、图谱关系、语义对齐），MiniMax 做分析，结论回灌到 `memory/` Markdown。已有清晰目录约定：`agents/`、`skills/`、`knowledge/`、`memory/`。

本次要做两件叠加的事：
1. 把单分身升级为**多分身平台**：不同角色 = 不同分身，ontology 分身是其中之一。
2. 新增 **AI 产品经理（PM）分身**：现场粘贴项目资料 + 会议纪要，内嵌一个 **Hermes agent**（开源 agent 框架，NousResearch）执行用户自定义的 `meeting-to-prd-workflow` skill，MiniMax 作为 LLM 后端，生成 PRD。

演示定位：平台为主，PM 分身跑通一个有说服力的 demo。最小可演示策略，不追求生产级完整。

## 关键决策

- **PM 分身不是预设 prompt 模板**，而是内嵌真正的 agent（Hermes）按 skill 多阶段工作流自主执行。
- **引擎差异化**：ontology 分身用 MiniMax 直调；PM 分身用 Hermes CLI（MiniMax 驱动）。正好展示平台「不同分身可接不同 agent 后端」的架构优势。
- **Hermes 形态约束**：Hermes 是交互式 Python CLI，安装 `curl | bash`，通过 `/skill-name` 跑 skill，没有干净的 headless HTTP/SDK 接口。其 skill 格式兼容 agentskills.io 开放标准——与项目 `skills/*.SKILL.md`、用户的 `meeting-to-prd-workflow/SKILL.md` 同格式。支持任意 OpenAI 兼容后端（含 MiniMax）。
- **演示形态**：Web 内调 Hermes CLI（子进程驱动）。
- **PRD 粒度**：skill 的「Demo 模式」精简产出（项目定位、演示主线、模块闭环、宜搭页面与字段、讲解路径），而非完整 DOCX+截图+多阶段。完整产出留在 skill 本身作为「后续落地」。

## 架构

现有 React + Express 单体不变。引入 **Twin 注册表**，左侧 `TwinRail` 切换分身。

### 后端

**分身注册表 `server/twins.ts`**
```
{ id, name, icon, kind: "ontology" | "pm" }
```

**Ontology 分身**：复用现有 `analyzeWithMiniMax`，`/api/analyze` 不动。

**PM 分身后端 `server/pm.ts` + `server/hermes.ts`**：
- `/api/pm/draft`：接收 `{ material: string }`（现场粘贴的项目资料+会议纪要）。
- 把文本写入临时工作目录 → `spawn` 调 `hermes` 非交互跑 `/meeting-to-prd-workflow`（MiniMax 配置预设）→ 捕获输出 → 解析为结构化 PRD JSON → 返回。
- **降级保障**：Hermes 不可用/超时 → 确定性 fallback（直接 MiniMax + skill 全文注入），现场绝不空白。这是 demo 安全网。

### 前端

- `TwinRail`（左侧分身边栏）：Ontology 分身 / PM 分身。
- 主工作区按 `kind` 渲染：ontology → 现有图谱工作台；pm → PRD 生成界面（左粘贴框，右渲染 PRD + 导出 Markdown）。
- Header 显示当前分身名。

### 记忆回灌

PM 分身的 PRD 结论回灌 `memory/`，保持「记忆负责演进」叙事一致。

## PRD 输出形状（Demo 模式）

对齐 skill `references/prd-structure.md` 的 Demo 模式产出：
- 项目定位（一句话价值）
- 演示主线（20 分钟路径、三段式闭环：洞察→执行→复盘/增长）
- 模块闭环
- 宜搭页面与字段矩阵（页面、字段、控件类型、样本数据来源、展示目的）
- 讲解路径

约束（编码进 prompt / 由 Hermes skill 保证）：动态推导页面字段、不套固定行业模板、Demo 模式表达体面（不写用户 prompt、不写「假数据」）。

## 测试

沿用 vitest：
- `server/pm.ts`：PRD 解析、Hermes 输出解析、降级 fallback。
- `/api/pm/draft`：API 测试（同 `tests/api.test.ts` 风格）。

## 今晚执行顺序

1. **先验证 Hermes**：安装、配 MiniMax、手动跑通一次 `/meeting-to-prd-workflow`。**此步成败决定走主路还是直接用降级路演示。**
2. 后端接入（带降级网）。
3. 前端 TwinRail + PM 工作区。
4. 端到端跑通 + 测试。

## 风险

- Hermes 是交互式 CLI，子进程驱动、输出解析、MiniMax 兼容性都是未验证项——最高风险。降级路是兜底。
- 演示时间紧，范围严格控制在「平台切换 + PM 分身出一份 Demo 模式 PRD」，不扩展。
