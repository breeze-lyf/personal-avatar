import { useEffect, useRef, useState } from "react";
import { fetchTask, runTwin } from "../api";
import type { ProjectSummary, TwinSummary, TwinTask } from "../types";

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

interface TwinWorkspaceProps {
  twin: TwinSummary;
  projectId: string | null;
  projects: ProjectSummary[];
  onProjectSelect: (id: string) => void;
  onExecutionChange: (
    status: "idle" | "running" | "completed" | "failed"
  ) => void;
  onCompleted: () => Promise<void>;
}

export function TwinWorkspace({
  twin,
  projectId,
  projects,
  onProjectSelect,
  onExecutionChange,
  onCompleted
}: TwinWorkspaceProps) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [mode, setMode] = useState<"hermes" | "fallback" | "minimax" | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [task, setTask] = useState<TwinTask | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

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

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const submit = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    setOutput("");
    setMode("");
    setTask(null);
    onExecutionChange("running");
    try {
      const created = await runTwin(twin.id, input.trim(), projectId);
      let current = created.task;
      setTask(current);
      while (current.status === "queued" || current.status === "running") {
        await new Promise((resolve) => setTimeout(resolve, 800));
        current = (await fetchTask(current.id)).task;
        if (mountedRef.current) setTask(current);
      }
      if (current.status === "failed") {
        throw new Error(current.error ?? "分身执行失败");
      }
      if (!current.result) throw new Error("任务完成但没有输出");
      setOutput(current.result.text);
      setMode(current.result.mode);
      onExecutionChange("completed");
      await onCompleted();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "分身执行失败"
      );
      onExecutionChange("failed");
    } finally {
      setLoading(false);
    }
  };

  const exportMarkdown = () => {
    const blob = new Blob([output], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${twin.id}-output.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="twin-workspace">
      <div className="twin-workspace-header">
        <div>
          <span className="eyebrow">ACTIVE TWIN WORKSPACE</span>
          <h1>{twin.name}</h1>
          <p>{twin.intro}</p>
        </div>
        <label className="project-context">
          <span>当前项目空间</span>
          <select
            value={projectId ?? ""}
            onChange={(event) => onProjectSelect(event.target.value)}
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name} · {project.stats.entities} 对象
              </option>
            ))}
          </select>
          <small>读取该项目的真实资料，执行结果也会回灌到该项目。</small>
        </label>
      </div>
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
            {loading ? "分身执行中..." : twin.actionLabel}
          </button>
          {loading && (
            <div className="twin-progress">
              <div className="twin-progress-head">
                <span className="twin-progress-dot" />
                <strong>{task?.message ?? "正在创建真实任务"}</strong>
                <span className="twin-progress-time">已用时 {formatElapsed(elapsed)}</span>
              </div>
              <ol className="twin-progress-stages">
                {(task?.events ?? []).map((event, index, events) => (
                  <li
                    key={`${event.timestamp}-${event.stage}`}
                    className={index === events.length - 1 ? "active" : "done"}
                  >
                    {event.message}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {error && <p className="twin-error">{error}</p>}
        </div>
        <div className="twin-output-pane">
          <div className="twin-output-head">
            <span>{twin.outputLabel}</span>
            {mode && (
              <span className="twin-mode-tag">
                {mode === "minimax" ? "MiniMax 实时执行" : mode === "hermes" ? "数字分身实际执行" : "MiniMax 兼容执行"}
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
