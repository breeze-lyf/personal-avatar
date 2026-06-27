import { useEffect, useRef, useState } from "react";
import {
  createTwin,
  fetchTask,
  fetchPlatform,
  fetchProject,
  runTwin,
  updateTwin
} from "./api";
import { AgentRail } from "./components/AgentRail";
import { ChatPanel } from "./components/ChatPanel";
import { CreateTwinModal } from "./components/CreateTwinModal";
import { GraphWorkspace } from "./components/GraphWorkspace";
import { NewsWorkspace, buildNewsPrompt } from "./components/NewsWorkspace";
import { Header } from "./components/Header";
import type {
  AihotItem,
  CreateTwinPayload,
  PlatformResponse,
  ProjectResponse,
  TwinAttachmentPayload,
  TwinSummary,
  TwinTask
} from "./types";

const EMPTY_FOCUS_ENTITIES: string[] = [];

export default function App() {
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [chatTask, setChatTask] = useState<TwinTask | null>(null);
  const [chatOutput, setChatOutput] = useState("");
  const [chatMode, setChatMode] = useState<"hermes" | "fallback" | "minimax" | "">("");
  const [error, setError] = useState("");
  const [platform, setPlatform] = useState<PlatformResponse>({
    twins: [],
    projects: [],
    latestActivity: null
  });
  const [activeTwinId, setActiveTwinId] = useState("ontology");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [createTwinOpen, setCreateTwinOpen] = useState(false);
  const [editingTwin, setEditingTwin] = useState<TwinSummary | null>(null);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [selectedNewsId, setSelectedNewsId] = useState<string | null>(null);
  const [presetMessage, setPresetMessage] = useState<string | null>(null);
  const activeTwinIdRef = useRef(activeTwinId);

  useEffect(() => {
    void Promise.all([fetchPlatform(), fetchProject()])
      .then(([platformData, projectData]) => {
        setPlatform(platformData);
        setProject(projectData);
        setActiveProjectId(platformData.projects[0]?.id ?? null);
      })
      .catch(() => setError("平台真实数据加载失败，请刷新页面。"));
  }, []);

  useEffect(() => {
    activeTwinIdRef.current = activeTwinId;
  }, [activeTwinId]);

  const resetConversation = () => {
    setLoading(false);
    setChatTask(null);
    setChatOutput("");
    setChatMode("");
    setError("");
  };

  const selectTwin = (twinId: string) => {
    if (twinId === activeTwinId) return;
    resetConversation();
    setSelectedNewsId(null);
    setPresetMessage(null);
    activeTwinIdRef.current = twinId;
    setActiveTwinId(twinId);
  };

  const selectNews = (item: AihotItem) => {
    setSelectedNewsId(item.id);
    setPresetMessage(buildNewsPrompt(item));
    setChatExpanded(false);
  };

  const runTwinConversation = async (
    message: string,
    attachments: TwinAttachmentPayload[] = []
  ) => {
    const twin = platform.twins.find((item) => item.id === activeTwinId);
    if (!twin) return;
    const runningTwinId = twin.id;
    setLoading(true);
    setError("");
    setChatOutput("");
    setChatMode("");
    setChatTask(null);

    try {
      const created = await runTwin(
        twin.id,
        message,
        activeProjectId,
        attachments
      );
      let current = created.task;
      if (activeTwinIdRef.current !== runningTwinId) return;
      setChatTask(current);
      while (current.status === "queued" || current.status === "running") {
        await new Promise((resolve) => setTimeout(resolve, 800));
        current = (await fetchTask(current.id)).task;
        if (activeTwinIdRef.current !== runningTwinId) return;
        setChatTask(current);
      }
      if (current.status === "failed") {
        throw new Error(current.error ?? "数字分身执行失败");
      }
      if (!current.result) throw new Error("数字分身没有返回结果");
      setChatOutput(current.result.text);
      setChatMode(current.result.mode);
      setPlatform(await fetchPlatform());
    } catch (requestError) {
      if (activeTwinIdRef.current !== runningTwinId) return;
      setError(
        requestError instanceof Error ? requestError.message : "数字分身对话失败"
      );
    } finally {
      if (activeTwinIdRef.current === runningTwinId) {
        setLoading(false);
      }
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

  const activeTwin = platform.twins.find((twin) => twin.id === activeTwinId);
  const submitNewTwin = async (payload: CreateTwinPayload) => {
    const response = editingTwin
      ? await updateTwin(editingTwin.id, payload)
      : await createTwin(payload);
    resetConversation();
    activeTwinIdRef.current = response.twin.id;
    setActiveTwinId(response.twin.id);
    setPlatform(await fetchPlatform());
    setEditingTwin(null);
  };

  return (
    <div className="app-shell">
      <Header />
      {error && <div className="error-banner">{error}</div>}
      <div className="platform-body">
        <main className={`dashboard ${chatExpanded ? "chat-expanded" : ""}`}>
          <AgentRail
            twin={
              activeTwin ??
              platform.twins.find((twin) => twin.id === "ontology")!
            }
            twins={platform.twins}
            activeTwinId={activeTwinId}
            onTwinSelect={selectTwin}
            onEditTwin={(twin) => {
              setEditingTwin(twin);
              setCreateTwinOpen(true);
            }}
            onCreateTwin={() => {
              setEditingTwin(null);
              setCreateTwinOpen(true);
            }}
            latestActivity={platform.latestActivity}
          />
          {!chatExpanded &&
            (activeTwin?.view === "news" ? (
              <NewsWorkspace
                twin={activeTwin}
                selectedId={selectedNewsId}
                onSelectNews={selectNews}
              />
            ) : (
              <GraphWorkspace
                project={project}
                twin={
                  activeTwin ??
                  platform.twins.find((twin) => twin.id === "ontology")!
                }
                focusEntities={EMPTY_FOCUS_ENTITIES}
                loading={loading}
                latestActivity={platform.latestActivity}
              />
            ))}
          {activeTwin && (
            <ChatPanel
              twin={activeTwin}
              task={chatTask}
              output={chatOutput}
              mode={chatMode}
              expanded={chatExpanded}
              presetMessage={presetMessage}
              onPresetConsumed={() => setPresetMessage(null)}
              onToggleExpanded={() => setChatExpanded((value) => !value)}
              loading={loading}
              onSend={runTwinConversation}
            />
          )}
        </main>
      </div>
      <CreateTwinModal
        open={createTwinOpen}
        twin={editingTwin}
        onClose={() => {
          setCreateTwinOpen(false);
          setEditingTwin(null);
        }}
        onSubmit={submitNewTwin}
      />
    </div>
  );
}
