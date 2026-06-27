const AIHOT_URL = "https://aihot.virxact.com/";
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const CACHE_TTL_MS = 5 * 60 * 1000;

export interface AihotItem {
  id: string;
  title: string;
  summary: string;
  reason: string;
  source: string;
  tags: string[];
  url: string;
  dateLabel: string;
  timeLabel: string;
  score: number | null;
}

interface AihotCache {
  fetchedAt: number;
  items: AihotItem[];
}

let cache: AihotCache | null = null;

export async function loadAihotItems(
  limit = 24,
  force = false
): Promise<AihotItem[]> {
  if (!force && cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.items.slice(0, limit);
  }
  const items = await fetchAihotItems();
  cache = { fetchedAt: Date.now(), items };
  return items.slice(0, limit);
}

async function fetchAihotItems(): Promise<AihotItem[]> {
  const response = await fetch(`${AIHOT_URL}?_t=${Date.now()}`, {
    headers: { "user-agent": USER_AGENT, accept: "text/html" }
  });
  if (!response.ok) {
    throw new Error(`AI 热点抓取失败：${response.status}`);
  }
  const html = await response.text();
  const decoded = decodeRscStream(html);
  const raw = extractInitialItems(decoded);
  return raw.map(normalizeItem).filter((item) => item.title);
}

function decodeRscStream(html: string): string {
  const pushes = [
    ...html.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g)
  ].map((match) => match[1]);
  if (!pushes.length) return "";
  return JSON.parse(`"${pushes.join("")}"`);
}

function extractInitialItems(decoded: string): Record<string, unknown>[] {
  const key = '"initialItems":';
  const keyAt = decoded.indexOf(key);
  if (keyAt < 0) return [];
  const start = keyAt + key.length;
  let depth = 0;
  for (let i = start; i < decoded.length; i += 1) {
    const char = decoded[i];
    if (char === "[") depth += 1;
    else if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(decoded.slice(start, i + 1));
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}

function normalizeItem(raw: Record<string, unknown>): AihotItem {
  const source = raw.source as { name?: unknown } | null | undefined;
  const tags = Array.isArray(raw.aiTags)
    ? (raw.aiTags as unknown[])
        .map((entry) => {
          if (typeof entry === "string") return entry;
          if (entry && typeof entry === "object") {
            const value = (entry as { tag?: unknown }).tag;
            if (typeof value === "string") return value;
          }
          return "";
        })
        .filter(Boolean)
        .slice(0, 4)
    : [];
  return {
    id: String(raw.id ?? ""),
    title: String(raw.titleZh ?? raw.title ?? "").trim(),
    summary: String(raw.summaryZh ?? "").trim(),
    reason: String(raw.aiSelectedReason ?? "").trim(),
    source:
      source && typeof source.name === "string" ? source.name : "AI HOT",
    tags,
    url: String(raw.url ?? ""),
    dateLabel: String(raw.dateLabel ?? ""),
    timeLabel: String(raw.timeLabel ?? ""),
    score:
      typeof raw.finalScore === "number"
        ? raw.finalScore
        : typeof raw.qualityScore === "number"
          ? raw.qualityScore
          : null
  };
}
