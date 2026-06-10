import { useEffect, useRef, useState } from "react";
import { runTwin } from "../api";
import type { TwinSummary } from "../types";

const STAGES = [
  "读取材料与范围契约",
  "盘点客户材料",
  "提炼会议与业务主线",
  "识别业务对象与编号",
  "设计宜搭页面与字段",
  "构建业务闭环与字段闭环",
  "校验与生成 PRD 正文"
];

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

interface TwinWorkspaceProps {
  twin: TwinSummary;
}

export function TwinWorkspace({ twin }: TwinWorkspaceProps) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [mode, setMode] = useState<"hermes" | "fallback" | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (loading) {
      setElapsed(0);
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setElapsed(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loading]);

  const stageIndex = Math.min(Math.floor(elapsed / 20), STAGES.length - 1);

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
            {loading ? "分身执行中..." : "生成 PRD"}
          </button>
          {loading && (
            <div className="twin-progress">
              <div className="twin-progress-head">
                <span className="twin-progress-dot" />
                <strong>{STAGES[stageIndex]}</strong>
                <span className="twin-progress-time">已用时 {formatElapsed(elapsed)}</span>
              </div>
              <ol className="twin-progress-stages">
                {STAGES.map((stage, index) => (
                  <li
                    key={stage}
                    className={
                      index < stageIndex
                        ? "done"
                        : index === stageIndex
                          ? "active"
                          : ""
                    }
                  >
                    {stage}
                  </li>
                ))}
              </ol>
            </div>
          )}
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
