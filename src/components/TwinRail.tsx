import { Pencil, Plus } from "lucide-react";
import type { TwinSummary } from "../types";

interface TwinRailProps {
  twins: TwinSummary[];
  activeId: string;
  onSelect: (id: string) => void;
  onEdit: (twin: TwinSummary) => void;
  onCreate: () => void;
}

export function TwinRail({
  twins,
  activeId,
  onSelect,
  onEdit,
  onCreate
}: TwinRailProps) {
  return (
    <nav className="twin-rail" aria-label="分身切换">
      <div className="twin-rail-head">
        <div>
          <span className="eyebrow">TWIN SWITCH</span>
          <h3>我的分身</h3>
        </div>
        <span className="count-badge">{twins.length}</span>
      </div>
      {twins.map((twin) => (
        <div
          key={twin.id}
          className={`twin-rail-entry${
            twin.id === activeId ? " active" : ""
          }`}
        >
          <button
            type="button"
            className="twin-rail-item"
            onClick={() => onSelect(twin.id)}
          >
            <span className="twin-rail-icon">
              {twin.name.slice(0, 1)}
            </span>
            <span className="twin-rail-copy">
              <strong>{twin.name}</strong>
              <span>{twin.tagline}</span>
            </span>
            <small>{formatTwinResources(twin)}</small>
          </button>
          <button
            type="button"
            className="twin-edit-button"
            onClick={() => onEdit(twin)}
            aria-label={`编辑${twin.name}`}
            title="编辑分身"
          >
            <Pencil size={13} />
          </button>
        </div>
      ))}
      <button type="button" className="twin-rail-help" onClick={onCreate}>
        <span className="twin-add-icon"><Plus size={14} /></span>
        <span>
          新增分身
          <code>上传 Skill / 文档 / Prompt</code>
        </span>
      </button>
    </nav>
  );
}

function formatTwinResources(twin: TwinSummary) {
  const resources = [];
  if (twin.skill) resources.push("1 Skill");
  if (twin.documentCount) resources.push(`${twin.documentCount} 文档`);
  return resources.join(" · ") || "Prompt 分身";
}
