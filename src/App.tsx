import { useEffect, useRef, useState } from "react";
import { analyzeProject, fetchProject } from "./api";
import { AgentRail } from "./components/AgentRail";
import { ChatPanel } from "./components/ChatPanel";
import { GraphWorkspace } from "./components/GraphWorkspace";
import { Header } from "./components/Header";
import { fetchTwins } from "./api";
import { TwinRail } from "./components/TwinRail";
import { TwinWorkspace } from "./components/TwinWorkspace";
import type { Analysis, ProjectResponse, TwinSummary } from "./types";

export default function App() {
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeAgent, setActiveAgent] = useState(-1);
  const [error, setError] = useState("");
  const [twins, setTwins] = useState<TwinSummary[]>([]);
  const [activeTwinId, setActiveTwinId] = useState("ontology");
  const agentTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchProject()
      .then(setProject)
      .catch(() => setError("项目数据加载失败，请刷新页面。"));
    fetchTwins()
      .then((data) => setTwins(data.twins))
      .catch(() => undefined);
    return () => {
      if (agentTimer.current) clearInterval(agentTimer.current);
    };
  }, []);

  const runAnalysis = async (message: string) => {
    setLoading(true);
    setError("");
    setActiveAgent(0);
    let index = 0;
    agentTimer.current = setInterval(() => {
      index = Math.min(index + 1, 3);
      setActiveAgent(index);
    }, 700);

    try {
      const response = await analyzeProject(message);
      if (agentTimer.current) clearInterval(agentTimer.current);
      setActiveAgent(4);
      setAnalysis(response.analysis);
      setProject((current) =>
        current ? { ...current, memory: response.memory } : current
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "分析请求失败"
      );
      setActiveAgent(-1);
    } finally {
      if (agentTimer.current) clearInterval(agentTimer.current);
      setLoading(false);
    }
  };

  if (!project) {
    return (
      <main className="loading-screen">
        <div className="loading-logo">LYF</div>
        <h1>正在唤醒罗宇锋数字分身</h1>
        <p>{error || "同步个人知识库与业务本体..."}</p>
      </main>
    );
  }

  const activeTwin = twins.find((twin) => twin.id === activeTwinId);

  return (
    <div className="app-shell">
      <Header />
      {error && <div className="error-banner">{error}</div>}
      <div className="platform-body">
        {twins.length > 0 && (
          <TwinRail
            twins={twins}
            activeId={activeTwinId}
            onSelect={setActiveTwinId}
          />
        )}
        {activeTwin?.view === "document" ? (
          <TwinWorkspace twin={activeTwin} />
        ) : (
          <main className="dashboard">
            <AgentRail
              activeAgent={activeAgent}
              latestMemory={project.memory?.summary}
            />
            <GraphWorkspace
              project={project}
              focusEntities={analysis?.entities ?? []}
              loading={loading}
            />
            <ChatPanel
              analysis={analysis}
              loading={loading}
              onAnalyze={runAnalysis}
            />
          </main>
        )}
      </div>
    </div>
  );
}
