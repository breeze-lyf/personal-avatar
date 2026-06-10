import "dotenv/config";

export interface MiniMaxConfig {
  apiBase: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
}

export function loadMiniMaxConfig(): MiniMaxConfig {
  return {
    apiBase: process.env.MINIMAX_API_BASE ?? "https://api.minimax.chat/v1",
    apiKey: process.env.MINIMAX_API_KEY ?? "",
    model: process.env.MINIMAX_MODEL ?? "",
    timeoutMs: Number(process.env.MINIMAX_TIMEOUT_MS ?? 15000)
  };
}
