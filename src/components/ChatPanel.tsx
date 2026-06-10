import { useState, type FormEvent } from "react";
import type { Analysis } from "../types";

interface ChatPanelProps {
  analysis: Analysis | null;
  loading: boolean;
  onAnalyze: (message: string) => Promise<void>;
}

const prompts = [
  "分析希屋模型的核心业务对象",
  "找出跨部门语义和数据口径冲突",
  "生成客户可理解的业务本体建议"
];

export function ChatPanel({ analysis, loading, onAnalyze }: ChatPanelProps) {
  const [message, setMessage] = useState(prompts[0]);
  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!message.trim() || loading) return;
    await onAnalyze(message.trim());
  };

  return (
    <aside className="chat-panel">
      <div className="chat-heading">
        <div className="assistant-avatar">罗</div>
        <div>
          <span className="eyebrow">TWIN CONVERSATION</span>
          <h2>与罗宇锋分身协作</h2>
        </div>
        <span className="online-pill">在线</span>
      </div>

      <div className="quick-prompts">
        {prompts.map((prompt) => (
          <button key={prompt} onClick={() => setMessage(prompt)}>
            {prompt}
          </button>
        ))}
      </div>

      <div className="conversation">
        <div className="bubble assistant">
          <span>罗宇锋分身</span>
          我是罗宇锋的数字分身。当前已进入“希屋非标制造”项目空间，你可以让我识别核心对象、梳理关系，或检查语义口径冲突。
        </div>

        {loading && (
          <div className="thinking-card">
            <div className="thinking-orbit"><i /><i /><i /></div>
            <div>
              <strong>Agent 团队正在协作</strong>
              <span>分析业务对象与关系链路...</span>
            </div>
          </div>
        )}

        {analysis && !loading && (
          <>
            <div className="bubble assistant analysis-summary">
              <div className="response-meta">
                <span>{analysis.mode === "live" ? "MiniMax 实时分析" : "演示保障模式"}</span>
                <span>已回灌</span>
              </div>
              <p>{analysis.summary}</p>
            </div>

            <section className="result-block">
              <h3>Agent 协作结论</h3>
              {analysis.agents.map((agent) => (
                <div className="finding" key={agent.name}>
                  <strong>{agent.name}</strong>
                  <p>{agent.finding}</p>
                </div>
              ))}
            </section>

            <section className="result-block warning">
              <h3>语义与口径问题</h3>
              {analysis.semanticIssues.map((issue) => (
                <p key={issue}>• {issue}</p>
              ))}
            </section>

            <section className="result-block recommendation">
              <h3>建议下一步</h3>
              {analysis.recommendations.map((item, index) => (
                <p key={item}><b>{index + 1}</b>{item}</p>
              ))}
            </section>
          </>
        )}
      </div>

      <form className="chat-input" onSubmit={submit}>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="描述你的业务建模任务..."
          rows={3}
        />
        <div>
          <span>将调用 Chief + 3 个专业 Agent</span>
          <button disabled={loading} type="submit">
            {loading ? "分析中..." : "开始分析"}
          </button>
        </div>
      </form>
    </aside>
  );
}
