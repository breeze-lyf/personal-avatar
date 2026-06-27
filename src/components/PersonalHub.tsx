import {
  Activity,
  ArrowUpRight,
  ChartCandlestick,
  RefreshCw
} from "lucide-react";
import type { ActivityRecord } from "../types";

interface PersonalHubProps {
  latestActivity: ActivityRecord | null;
}

const stockAdvisorUrl =
  import.meta.env.VITE_STOCK_ADVISOR_URL ?? "https://stock.yufeng.fun";

export function PersonalHub({ latestActivity }: PersonalHubProps) {
  return (
    <section className="personal-hub" id="knowledge">
      <section className="panel memory-card">
        <div className="panel-title compact">
          <div>
            <span className="eyebrow">MEMORY</span>
            <h3>最近回灌</h3>
          </div>
          <span className="sync-icon"><RefreshCw size={15} /></span>
        </div>
        <p>
          {latestActivity?.outputSummary ??
            "尚无真实执行记录，完成任务后将在这里显示。"}
        </p>
        <div className="memory-meta">
          <span>
            {latestActivity
              ? `${latestActivity.twinName} · ${latestActivity.projectName ?? "无项目"}`
              : "activity-log.md"}
          </span>
          <span className="success-text">
            {latestActivity ? formatMode(latestActivity.mode) : "等待执行"}
          </span>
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
            <span>{stockAdvisorUrl.replace(/^https?:\/\//, "")}</span>
            <a href={stockAdvisorUrl} target="_blank" rel="noreferrer">
              打开系统 <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </section>
    </section>
  );
}

function formatMode(mode: ActivityRecord["mode"]) {
  if (mode === "minimax") return "MiniMax 实时";
  if (mode === "hermes") return "数字分身运行时";
  if (mode === "live") return "实时分析";
  return "兼容模式";
}
