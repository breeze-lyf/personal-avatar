import type { TwinSummary } from "../types";

interface TwinRailProps {
  twins: TwinSummary[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function TwinRail({ twins, activeId, onSelect }: TwinRailProps) {
  return (
    <nav className="twin-rail" aria-label="分身切换">
      <div className="twin-rail-title">分身</div>
      {twins.map((twin) => (
        <button
          key={twin.id}
          type="button"
          className={`twin-rail-item${
            twin.id === activeId ? " active" : ""
          }`}
          onClick={() => onSelect(twin.id)}
        >
          <strong>{twin.name}</strong>
          <span>{twin.tagline}</span>
        </button>
      ))}
    </nav>
  );
}
