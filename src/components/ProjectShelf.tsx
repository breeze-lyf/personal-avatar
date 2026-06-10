import {
  BriefcaseBusiness,
  CheckCircle2,
  CircleDashed,
  Factory,
  Plus
} from "lucide-react";

const projects = [
  {
    name: "希屋非标制造",
    type: "业务本体与系统集成",
    status: "当前演示",
    icon: Factory,
    tone: "teal"
  },
  {
    name: "云南白药",
    type: "FDE 数字化营销 AI",
    status: "方案已沉淀",
    icon: BriefcaseBusiness,
    tone: "blue"
  },
  {
    name: "智能办公 AI",
    type: "能力评估与会议知识",
    status: "知识已回灌",
    icon: CheckCircle2,
    tone: "purple"
  },
  {
    name: "新客户项目",
    type: "接入资料后自动建模",
    status: "等待接入",
    icon: Plus,
    tone: "muted"
  }
];

export function ProjectShelf() {
  return (
    <section className="project-shelf panel" id="projects">
      <div className="shelf-header">
        <div>
          <span className="eyebrow">PROJECT MEMORY</span>
          <h2>项目空间</h2>
        </div>
        <span className="shelf-count">4 个隔离知识空间</span>
      </div>
      <div className="project-grid">
        {projects.map((project, index) => (
          <article
            className={`project-card ${index === 0 ? "active" : ""}`}
            key={project.name}
          >
            <div className={`project-icon ${project.tone}`}>
              <project.icon size={18} />
            </div>
            <div className="project-copy">
              <strong>{project.name}</strong>
              <span>{project.type}</span>
            </div>
            <div className="project-status">
              {index === 3 ? <CircleDashed size={12} /> : <CheckCircle2 size={12} />}
              {project.status}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
