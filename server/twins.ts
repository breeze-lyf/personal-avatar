import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export interface TwinConfig {
  id: string;
  name: string;
  tagline: string;
  view: "graph" | "document";
  skill: string | null;
  inputLabel: string;
  intro: string;
}

export async function loadTwins(directory: string): Promise<TwinConfig[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const twins: TwinConfig[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const raw = await readFile(
        join(directory, entry.name, "twin.json"),
        "utf8"
      );
      twins.push(JSON.parse(raw) as TwinConfig);
    } catch {
      continue;
    }
  }
  return twins.sort((a, b) => a.id.localeCompare(b.id));
}
