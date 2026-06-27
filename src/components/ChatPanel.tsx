import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Download, Maximize2, Minimize2, Paperclip } from "lucide-react";
import type {
  TwinAttachmentPayload,
  TwinSummary,
  TwinTask
} from "../types";

type TaskArtifact = NonNullable<
  NonNullable<TwinTask["result"]>["artifacts"]
>[number];

interface ChatPanelProps {
  twin: TwinSummary;
  task: TwinTask | null;
  loading: boolean;
  output: string;
  mode: "hermes" | "fallback" | "minimax" | "";
  expanded: boolean;
  presetMessage?: string | null;
  onPresetConsumed?: () => void;
  onToggleExpanded: () => void;
  onSend: (
    message: string,
    attachments: TwinAttachmentPayload[]
  ) => Promise<void>;
}

export function ChatPanel({
  twin,
  task,
  loading,
  output,
  mode,
  expanded,
  presetMessage,
  onPresetConsumed,
  onToggleExpanded,
  onSend
}: ChatPanelProps) {
  const prompts = useMemo(() => getPrompts(twin), [twin]);
  const [message, setMessage] = useState(prompts[0]);
  const [attachments, setAttachments] = useState<File[]>([]);

  useEffect(() => {
    setMessage(prompts[0]);
    setAttachments([]);
  }, [prompts, twin.id]);

  useEffect(() => {
    if (presetMessage == null) return;
    setMessage(presetMessage);
    onPresetConsumed?.();
  }, [presetMessage, onPresetConsumed]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!message.trim() || loading) return;
    await onSend(message.trim(), await Promise.all(attachments.map(fileToPayload)));
    setAttachments([]);
  };

  const downloadMarkdown = () => {
    const blob = new Blob([output], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${twin.id}-digital-twin-output.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadArtifact = (artifact: TaskArtifact) => {
    const bytes = Uint8Array.from(atob(artifact.contentBase64), (char) =>
      char.charCodeAt(0)
    );
    const blob = new Blob([bytes], { type: artifact.mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = artifact.name;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside className="chat-panel">
      <div className="chat-heading">
        <div className="assistant-avatar">罗</div>
        <div>
          <span className="eyebrow">TWIN CONVERSATION</span>
          <h2>与{twin.name}协作</h2>
        </div>
        <button
          type="button"
          className="chat-expand-button"
          onClick={onToggleExpanded}
          aria-label={expanded ? "缩小对话窗口" : "放大对话窗口"}
        >
          {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        <span className="online-pill">在线</span>
      </div>

      <div className="quick-prompts">
        {prompts.map((prompt) => (
          <button type="button" key={prompt} onClick={() => setMessage(prompt)}>
            {prompt}
          </button>
        ))}
      </div>

      <div className="conversation">
        <div className="bubble assistant">
          <span>{twin.name}</span>
          当前对话会调用数字分身，并自动装载这个分身的 Skill、Prompt、附件和上下文。
        </div>

        {loading && (
          <div className="thinking-card">
            <div className="thinking-orbit"><i /><i /><i /></div>
            <div>
              <strong>{task?.message ?? "数字分身正在执行"}</strong>
              <span>{task?.stage ?? "queued"}</span>
            </div>
          </div>
        )}

        {output && !loading && (
          <div className="bubble assistant analysis-summary">
            <div className="response-meta">
              <span>{mode === "minimax" ? "MiniMax 实时执行" : mode === "hermes" ? "数字分身实际执行" : "MiniMax 兼容执行"}</span>
              <span>已回灌</span>
              <button type="button" onClick={downloadMarkdown}>
                <Download size={12} /> 下载 Markdown
              </button>
            </div>
            <MarkdownMessage content={output} />
            {task?.result?.artifacts?.length ? (
              <div className="artifact-list">
                {task.result.artifacts.map((artifact) => (
                  <button
                    type="button"
                    key={artifact.name}
                    onClick={() => downloadArtifact(artifact)}
                  >
                    <Download size={12} />
                    {artifact.name}
                    <small>{Math.ceil(artifact.size / 1024)}KB</small>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      <form className="chat-input" onSubmit={submit}>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="描述你的业务建模任务..."
          rows={3}
        />
        <div>
          <label className="chat-attachment">
            <Paperclip size={13} />
            {attachments.length
              ? `${attachments.length} 个附件`
              : "添加附件"}
            <input
              type="file"
              multiple
              onChange={(event) =>
                setAttachments(Array.from(event.currentTarget.files ?? []))
              }
            />
          </label>
          <span>将调用 {twin.name} 的数字分身上下文</span>
          <button disabled={loading} type="submit">
            {loading ? "执行中..." : "发送给数字分身"}
          </button>
        </div>
      </form>
    </aside>
  );
}

type MarkdownBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: number; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; rows: string[][] }
  | { type: "code"; text: string };

function MarkdownMessage({ content }: { content: string }) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);

  return (
    <div className="chat-markdown">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return renderHeading(block, index);
        }
        if (block.type === "list") {
          return (
            <ul key={index}>
              {block.items.map((item) => (
                <li key={item}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === "table") {
          const [header, ...rows] = block.rows;
          return (
            <div className="markdown-table-wrap" key={index}>
              <table>
                <thead>
                  <tr>
                    {header.map((cell) => (
                      <th key={cell}>{renderInline(cell)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={`${rowIndex}-${row.join("|")}`}>
                      {row.map((cell, cellIndex) => (
                        <td key={`${cellIndex}-${cell}`}>{renderInline(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === "code") {
          return <pre className="markdown-code" key={index}>{block.text}</pre>;
        }
        return <p key={index}>{renderInline(block.text)}</p>;
      })}
    </div>
  );
}

function parseMarkdown(content: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];
  let table: string[][] = [];
  let code: string[] = [];
  let inCode = false;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };
  const flushList = () => {
    if (!list.length) return;
    blocks.push({ type: "list", items: list });
    list = [];
  };
  const flushTable = () => {
    const usefulRows = table.filter((row) =>
      row.some((cell) => cell && !/^:?-{3,}:?$/.test(cell))
    );
    if (usefulRows.length) blocks.push({ type: "table", rows: usefulRows });
    table = [];
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushTable();
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      if (inCode) {
        blocks.push({ type: "code", text: code.join("\n") });
        code = [];
        inCode = false;
      } else {
        flushAll();
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      code.push(line);
      continue;
    }
    if (!trimmed) {
      flushAll();
      continue;
    }
    if (isTableLine(trimmed)) {
      flushParagraph();
      flushList();
      table.push(parseTableRow(trimmed));
      continue;
    }
    flushTable();
    const heading = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "heading",
        level: heading[1].length,
        text: heading[2]
      });
      continue;
    }
    const bullet = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bullet) {
      flushParagraph();
      list.push(bullet[1]);
      continue;
    }
    flushList();
    paragraph.push(trimmed);
  }

  if (inCode && code.length) blocks.push({ type: "code", text: code.join("\n") });
  flushAll();
  return blocks;
}

function renderHeading(block: Extract<MarkdownBlock, { type: "heading" }>, key: number) {
  if (block.level <= 1) return <h3 key={key}>{renderInline(block.text)}</h3>;
  if (block.level === 2) return <h4 key={key}>{renderInline(block.text)}</h4>;
  return <h5 key={key}>{renderInline(block.text)}</h5>;
}

function isTableLine(line: string) {
  return line.startsWith("|") && line.endsWith("|") && line.split("|").length > 2;
}

function parseTableRow(line: string) {
  return line
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function getPrompts(twin: TwinSummary): string[] {
  if (twin.view === "news") {
    return [
      "点击左侧任意热点，我会基于这条新闻为你解读",
      "今天的 AI 行业有哪些值得关注的趋势？",
      "把最近的热点按重要性帮我排个序"
    ];
  }

  if (twin.id === "product-manager") {
    return [
      "把会议纪要整理成 PRD",
      "提炼目标用户、核心需求和验收标准",
      "生成可执行的产品方案和待确认问题"
    ];
  }

  if (twin.id === "ontology") {
    return [
      "分析当前项目的核心业务对象",
      "找出跨部门语义和数据口径冲突",
      "生成客户可理解的业务本体建议"
    ];
  }

  return [
    `让${twin.name}基于附件给出行动建议`,
    `提炼${twin.name}需要记住的关键上下文`,
    `生成${twin.outputLabel}并列出下一步`
  ];
}

async function fileToPayload(file: File): Promise<TwinAttachmentPayload> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`${file.name} 读取失败`));
    reader.readAsDataURL(file);
  });
  return {
    name: file.name,
    contentBase64: dataUrl.split(",")[1] ?? ""
  };
}
