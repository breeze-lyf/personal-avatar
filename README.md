# 罗宇锋多分身工作台

以罗宇锋为本体的多分身工作台。分身代表一类专业能力，Agent 是分身内部的执行团队，项目空间提供真实客户上下文，Skill 定义执行方法，真实任务结果会回灌到活动记录。

当前注册了本体分身和 AI 产品经理分身，真实项目空间是希屋非标制造；AI 美股交易投顾作为独立摸鱼专区接入。

## 明天最快启动

```bash
cd /Users/breeze/Dev/luoyufeng-ontology-twin
npm install
./scripts/start-showcase.sh
```

打开：

- 数字分身：`http://localhost:8787`
- AI 美股投顾：`http://localhost:3200`
- 美股投顾 API：`http://localhost:8100/docs`
- DataAgent 保持：`http://localhost:3000`

脚本只启动没有占用端口的服务，不会停止其他项目。

## 单独启动数字分身

```bash
cd /Users/breeze/Dev/luoyufeng-ontology-twin
npm run dev
```

MiniMax 默认优先读取当前项目环境变量；未配置时复用：

```text
/Users/breeze/Dev/nano-ontoprompt/.env
```

密钥不会复制到仓库或发送到前端。API 异常时自动使用确定性的演示保障结果，现场不会出现空白。

## 验收闭环

| 验收项 | 交付 |
| --- | --- |
| 独立界面 | React 工作台，桌面三栏和移动端响应式 |
| Agent 协同 | Chief、本体建模、图谱关系、语义对齐 |
| 分身平台 | `twins/*/twin.json` 配置分身、Agent 和执行文案 |
| Skills | 本体 Skills + `meeting-to-prd-workflow` |
| 个人知识库 | `knowledge/profile.md`、`business.md`、`projects.md` |
| 真实任务 | 希屋 36 个对象、57 条关系的 DBML 本体分析 |
| MiniMax | OpenAI 兼容接口、30 秒超时、JSON 容错、降级保障 |
| 真实任务 | 异步任务 ID、Hermes/降级真实阶段和轮询状态 |
| 回灌 | 分身、项目、Skill、模式、耗时和结果摘要 |
| 摸鱼专区 | 独立 AI 美股投顾入口，知识与服务隔离 |
| 视频与路演 | 90 秒视频稿、8 分钟路演提词 |
| 630 清单 | 技术建设与销售支撑清单 |

## 现场演示顺序

1. 介绍“本体是认知骨架，项目是上下文，模型是推理能力，记忆负责演进”。
2. 展示 4 个 Agent 和 4 个隔离知识空间。
3. 切换希屋图谱的“核心链路 / 全部对象”。
4. 点击图谱节点查看属性与上下游。
5. 运行“分析希屋模型的核心业务对象”。
6. 展示 `MiniMax 实时分析`、4 Agent 结论和 `已回灌`。
7. 打开 AI 美股投顾，说明它是独立个人兴趣知识域。

## 核心概念

```text
罗宇锋本体
  └─ 专业分身
      ├─ Agent 团队
      ├─ Skill
      └─ 当前项目空间
           ├─ 真实资料/模型
           ├─ 执行产物
           └─ 项目记忆
```

- 分身：可以独立完成一类工作的能力容器。
- Agent：属于某个分身，负责该分身内部的专业分工。
- 项目空间：来自 `projects/*/project.json` 的真实业务上下文。
- 回灌：任务完成后写入 `memory/activity-log.md` 的真实执行记录。

## 新增分身

创建 `twins/<id>/twin.json`：

```json
{
  "id": "solution",
  "name": "解决方案分身",
  "tagline": "客户方案设计",
  "view": "document",
  "skill": "solution-design",
  "inputLabel": "粘贴客户资料",
  "intro": "从客户资料生成解决方案。",
  "actionLabel": "生成方案",
  "outputLabel": "解决方案输出",
  "agents": [
    { "id": "chief", "name": "方案 Chief Agent", "role": "拆解任务" },
    { "id": "business", "name": "业务分析 Agent", "role": "识别业务问题" }
  ],
  "stages": ["准备资料", "Hermes 执行", "生成方案", "写入记忆"]
}
```

如果配置了 `skill`，还需创建 `skills/<skill>/SKILL.md`。重启服务后注册表会自动发现，不需要修改 React 页面。

## 新增项目空间

创建：

```text
projects/<id>/
  project.json
  model.dbml
```

`project.json` 示例：

```json
{
  "id": "customer-a",
  "name": "客户 A",
  "description": "客户 A 真实业务项目",
  "status": "active",
  "assets": { "dbml": "model.dbml" }
}
```

对象数、关系数和分类数会从 DBML 实时解析，页面不接受手写统计。

完整提词见 `videos/demo-runbook.md`。

## 开发验证

```bash
npm test
npm run build
```

主要目录：

```text
agents/      Agent 角色合同
skills/      可复用工作技能
twins/       分身注册配置与 Agent 团队
projects/    真实项目空间及其资产
knowledge/   本体、业务与项目知识
memory/      对话记录与真实活动回灌
data/        希屋 DBML 真实样例
videos/      视频与路演稿
funnels/     630 建设清单
src/         React 工作台
server/      Express、MiniMax、本体解析与记忆服务
```
