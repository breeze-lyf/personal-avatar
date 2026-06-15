import {
  CheckCircle2,
  Factory,
} from "lucide-react";
import type { ProjectSummary } from "../types";

interface ProjectShelfProps {
  projects: ProjectSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function ProjectShelf({
  projects,
  activeId,
  onSelect
}: ProjectShelfProps) {
  return (
    <section className="project-shelf panel" id="projects">
      <div className="shelf-header">
        <div>
          <span className="eyebrow">PROJECT MEMORY</span>
          <h2>项目空间</h2>
        </div>
        <span className="shelf-count">{projects.length} 个真实项目空间</span>
      </div>
      <div className="project-grid">
        {projects.map((project) => (
          <button
            className={`project-card ${project.id === activeId ? "active" : ""}`}
            key={project.name}
            type="button"
            onClick={() => onSelect(project.id)}
          >
            <div className="project-icon teal">
              <Factory size={18} />
            </div>
            <div className="project-copy">
              <strong>{project.name}</strong>
              <span>{project.description}</span>
            </div>
            <div className="project-status">
              <CheckCircle2 size={12} />
              {project.stats.entities} 对象 · {project.stats.relations} 关系
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
