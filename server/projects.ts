import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { parseDbml, type OntologyModel } from "./dbml";

export interface ProjectConfig {
  id: string;
  name: string;
  description: string;
  status: "active" | "archived";
  assets: {
    dbml?: string;
  };
}

export interface RegisteredProject extends ProjectConfig {
  directory: string;
  model: OntologyModel | null;
  stats: {
    entities: number;
    relations: number;
    categories: number;
  };
}

export function buildProjectContext(
  project: RegisteredProject | null
): string {
  if (!project) return "";
  const model = project.model;
  if (!model) {
    return `当前项目空间：${project.name}\n项目说明：${project.description}`;
  }

  const objects = model.tables
    .map((table) => `${table.label}(${table.id})`)
    .join("、");
  const categories = [...new Set(model.tables.map((table) => table.category))]
    .join("、");
  return [
    `当前项目空间：${project.name}`,
    `项目说明：${project.description}`,
    `真实模型统计：${project.stats.entities} 个对象，${project.stats.relations} 条关系，${project.stats.categories} 个分类`,
    `核心对象：${model.coreObject}`,
    `业务分类：${categories}`,
    `真实业务对象：${objects}`
  ].join("\n");
}

function isProjectConfig(value: unknown): value is ProjectConfig {
  if (!value || typeof value !== "object") return false;
  const config = value as Partial<ProjectConfig>;
  return (
    typeof config.id === "string" &&
    typeof config.name === "string" &&
    typeof config.description === "string" &&
    (config.status === "active" || config.status === "archived") &&
    Boolean(config.assets && typeof config.assets === "object")
  );
}

export async function loadProjects(
  directory: string
): Promise<RegisteredProject[]> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => []
  );
  const projects: RegisteredProject[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const projectDirectory = join(directory, entry.name);
    try {
      const raw = await readFile(
        join(projectDirectory, "project.json"),
        "utf8"
      );
      const config = JSON.parse(raw) as unknown;
      if (!isProjectConfig(config)) continue;

      const model = config.assets.dbml
        ? parseDbml(
            await readFile(join(projectDirectory, config.assets.dbml), "utf8")
          )
        : null;
      projects.push({
        ...config,
        directory: projectDirectory,
        model,
        stats: {
          entities: model?.tables.length ?? 0,
          relations: model?.relationships.length ?? 0,
          categories: model
            ? new Set(model.tables.map((table) => table.category)).size
            : 0
        }
      });
    } catch {
      continue;
    }
  }

  return projects.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
}
