# 罗宇锋数字分身

以“罗宇锋本体能力”为核心的数字分身工作台。它使用本体定义认知结构，以项目空间隔离客户知识，通过 Chief + 3 个专业 Agent 完成业务对象、图谱关系和语义口径分析，并将结论持续回灌到本地 Markdown。

当前演示项目是希屋非标制造；AI 美股交易投顾作为独立摸鱼专区接入。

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
| Skills | `skills/` 下 4 个可读 Skill |
| 个人知识库 | `knowledge/profile.md`、`business.md`、`projects.md` |
| 真实任务 | 希屋 36 个对象、57 条关系的 DBML 本体分析 |
| MiniMax | OpenAI 兼容接口、30 秒超时、JSON 容错、降级保障 |
| 回灌 | 对话记忆、同步日志、最新记忆 JSON |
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
knowledge/   本体、业务与项目知识
memory/      对话和回灌记录
data/        希屋 DBML 真实样例
videos/      视频与路演稿
funnels/     630 建设清单
src/         React 工作台
server/      Express、MiniMax、本体解析与记忆服务
```

