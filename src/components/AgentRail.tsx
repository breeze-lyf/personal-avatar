import {
  Activity,
  ArrowUpRight,
  Bot,
  Brain,
  ChartCandlestick,
  GitBranch,
  Network,
  RefreshCw
} from "lucide-react";

interface AgentRailProps {
  activeAgent: number;
  latestMemory?: string;
}

const agents = [
  {
    name: "Chief Agent",
    role: "任务理解、拆解与结果汇总",
    icon: Bot
  },
  {
    name: "本体建模 Agent",
    role: "业务对象、属性与聚合根",
    icon: Brain
  },
  {
    name: "图谱关系 Agent",
    role: "关系链路与影响范围",
    icon: Network
  },
  {
    name: "语义对齐 Agent",
    role: "术语、字段与口径统一",
    icon: GitBranch
  }
];

const stockAdvisorUrl =
  import.meta.env.VITE_STOCK_ADVISOR_URL ?? "http://localhost:3200";

export function AgentRail({ activeAgent, latestMemory }: AgentRailProps) {
  return (
    <aside className="left-rail" id="knowledge">
      <section className="profile-card">
        <div className="profile-head">
          <div className="profile-avatar">罗</div>
          <div>
            <h2>罗宇锋</h2>
            <p>AI 产品经理 × 本体专家</p>
          </div>
        </div>
        <div className="status-row">
          <span><i className="status-dot" />数字分身在线</span>
          <span>记忆已同步</span>
        </div>
        <p className="mission">
          把客户资料转化为可理解、可推理、可复用的业务对象与关系模型。
        </p>
      </section>

      <section className="panel agent-panel">
        <div className="panel-title">
          <div>
            <span className="eyebrow">AGENT TEAM</span>
            <h3>我的专业 Agent 团队</h3>
          </div>
          <span className="count-badge">4</span>
        </div>
        <div className="agent-list">
          {agents.map((agent, index) => (
            <div
              className={`agent-item ${activeAgent === index ? "active" : ""} ${
                activeAgent > index ? "done" : ""
              }`}
              key={agent.name}
            >
              <div className="agent-icon"><agent.icon size={17} /></div>
              <div className="agent-copy">
                <strong>{agent.name}</strong>
                <span>{agent.role}</span>
              </div>
              <div className="agent-state">
                {activeAgent === index ? "执行中" : activeAgent > index ? "完成" : "待命"}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel memory-card">
        <div className="panel-title compact">
          <div>
            <span className="eyebrow">MEMORY</span>
            <h3>最近回灌</h3>
          </div>
          <span className="sync-icon"><RefreshCw size={15} /></span>
        </div>
        <p>{latestMemory ?? "等待完成第一次真实业务分析。"}</p>
        <div className="memory-meta">
          <span>conversation-memory.md</span>
          <span className="success-text">已连接</span>
        </div>
      </section>

      <section className="panel moyu-card" id="moyu">
        <div className="moyu-visual">
          <div className="market-wave" />
          <ChartCandlestick size={25} />
          <span>PERSONAL LAB</span>
        </div>
        <div className="moyu-copy">
          <div className="panel-title compact">
            <div>
              <span className="eyebrow">摸鱼专区 · 独立知识域</span>
              <h3>AI 美股交易投顾</h3>
            </div>
            <Activity size={17} className="positive-icon" />
          </div>
          <p>持仓、行情、宏观、新闻与 AI 分析的一体化个人投资研究系统。</p>
          <div className="moyu-actions">
            <span>{stockAdvisorUrl.replace("http://", "")}</span>
            <a href={stockAdvisorUrl} target="_blank" rel="noreferrer">
              打开系统 <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </section>
    </aside>
  );
}
