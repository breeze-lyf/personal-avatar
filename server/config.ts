import { config as loadEnv } from "dotenv";

loadEnv();
if (!process.env.MINIMAX_API_KEY) {
  loadEnv({
    path:
      process.env.MINIMAX_ENV_FILE ??
      "/Users/breeze/Dev/nano-ontoprompt/.env",
    override: false
  });
}

export interface MiniMaxConfig {
  apiBase: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
}

export function parseMiniMaxModel(
  explicitModel?: string,
  modelList?: string
): string {
  if (explicitModel?.trim()) return explicitModel.trim();
  if (!modelList?.trim()) return "";

  try {
    const parsed = JSON.parse(modelList) as unknown;
    if (Array.isArray(parsed) && typeof parsed[0] === "string") {
      return parsed[0].trim();
    }
  } catch {
    // Fall back to comma-separated provider configurations.
  }

  return modelList.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? "";
}

export function loadMiniMaxConfig(): MiniMaxConfig {
  return {
    apiBase: process.env.MINIMAX_API_BASE ?? "https://api.minimax.chat/v1",
    apiKey: process.env.MINIMAX_API_KEY ?? "",
    model: parseMiniMaxModel(
      process.env.MINIMAX_MODEL,
      process.env.MINIMAX_MODELS
    ),
    timeoutMs: Number(process.env.MINIMAX_TIMEOUT_MS ?? 30000)
  };
}
