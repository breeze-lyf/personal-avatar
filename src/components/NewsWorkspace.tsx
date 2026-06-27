import { useEffect, useState } from "react";
import { ArrowUpRight, Flame, MessageSquarePlus, RefreshCw } from "lucide-react";
import { fetchAihot } from "../api";
import type { AihotItem, TwinSummary } from "../types";

interface NewsWorkspaceProps {
  twin: TwinSummary;
  selectedId: string | null;
  onSelectNews: (item: AihotItem) => void;
}

export function NewsWorkspace({
  twin,
  selectedId,
  onSelectNews
}: NewsWorkspaceProps) {
  const [items, setItems] = useState<AihotItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = (force = false) => {
    setLoading(true);
    setError("");
    fetchAihot(force)
      .then((data) => setItems(data.items))
      .catch(() => setError("AI 热点加载失败，请稍后重试。"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="workspace news-workspace" id="workspace">
      <div className="workspace-intro panel news-intro">
        <div>
          <span className="eyebrow">AI HOTSPOT · LIVE FEED</span>
          <h1>{twin.name}</h1>
          <p>{twin.intro}</p>
        </div>
        <button
          type="button"
          className="news-refresh"
          onClick={() => load(true)}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? "spin" : ""} />
          {loading ? "刷新中" : "刷新热点"}
        </button>
      </div>

      <div className="news-feed-head">
        <span className="news-flame"><Flame size={15} /> 实时 AI 行业热点</span>
        <span className="news-hint">点击任意新闻 → 数字分身基于它为你解读</span>
      </div>

      {error && <div className="news-error">{error}</div>}

      <div className="news-list">
        {loading && !items.length
          ? Array.from({ length: 6 }).map((_, index) => (
              <div className="news-card skeleton" key={index}>
                <div className="news-skel-line" />
                <div className="news-skel-line short" />
              </div>
            ))
          : items.map((item) => (
              <div
                role="button"
                tabIndex={0}
                key={item.id}
                className={`news-card ${selectedId === item.id ? "is-selected" : ""}`}
                onClick={() => onSelectNews(item)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectNews(item);
                  }
                }}
              >
                <div className="news-card-top">
                  <span className="news-source">{item.source}</span>
                  <span className="news-time">
                    {item.dateLabel} {item.timeLabel}
                  </span>
                </div>
                <h3 className="news-title">{item.title}</h3>
                {item.summary && <p className="news-summary">{item.summary}</p>}
                {item.reason && (
                  <p className="news-reason">
                    <strong>推荐理由：</strong>
                    {item.reason}
                  </p>
                )}
                <div className="news-card-foot">
                  <div className="news-tags">
                    {item.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <span className="news-ask">
                    <MessageSquarePlus size={13} /> 向分身提问
                  </span>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      onClick={(event) => event.stopPropagation()}
                    >
                      原文 <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              </div>
            ))}
      </div>
    </section>
  );
}

export function buildNewsPrompt(item: AihotItem): string {
  return [
    `请基于以下 AI 热点新闻为我解读：`,
    "",
    `标题：${item.title}`,
    item.summary ? `摘要：${item.summary}` : "",
    item.source ? `来源：${item.source}` : "",
    item.url ? `原文：${item.url}` : ""
  ]
    .filter(Boolean)
    .join("\n");
}
