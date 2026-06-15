import type { ActivityRecord, TwinSummary } from "../types";
import { TwinRail } from "./TwinRail";

interface AgentRailProps {
  twin: TwinSummary;
  twins: TwinSummary[];
  activeTwinId: string;
  onTwinSelect: (id: string) => void;
  onEditTwin: (twin: TwinSummary) => void;
  onCreateTwin: () => void;
  latestActivity: ActivityRecord | null;
}

export function AgentRail({
  twins,
  activeTwinId,
  onTwinSelect,
  onEditTwin,
  onCreateTwin,
  latestActivity
}: AgentRailProps) {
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
          <span>{latestActivity ? "真实记录已同步" : "等待首次执行"}</span>
        </div>
        <p className="mission">
          把客户资料转化为可理解、可推理、可复用的业务对象与关系模型。
        </p>
      </section>

      <section className="panel agent-panel twin-agent-panel">
        <TwinRail
          twins={twins}
          activeId={activeTwinId}
          onSelect={onTwinSelect}
          onEdit={onEditTwin}
          onCreate={onCreateTwin}
        />
      </section>
    </aside>
  );
}
