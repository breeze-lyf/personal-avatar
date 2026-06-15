import { useEffect, useState } from "react";
import { Upload, X } from "lucide-react";
import type { CreateTwinPayload, TwinSummary } from "../types";

interface CreateTwinModalProps {
  open: boolean;
  twin?: TwinSummary | null;
  onClose: () => void;
  onSubmit: (payload: CreateTwinPayload) => Promise<void>;
}

export function CreateTwinModal({
  open,
  twin,
  onClose,
  onSubmit
}: CreateTwinModalProps) {
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [prompt, setPrompt] = useState("");
  const [skillFile, setSkillFile] = useState<File | null>(null);
  const [documents, setDocuments] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editing = Boolean(twin);

  useEffect(() => {
    if (!open) return;
    setName(twin?.name ?? "");
    setTagline(twin?.tagline ?? "");
    setPrompt(twin?.intro ?? "");
    setSkillFile(null);
    setDocuments([]);
    setError("");
  }, [open, twin]);

  if (!open) return null;

  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        name,
        tagline,
        prompt,
        skillFile: skillFile ? await fileToPayload(skillFile) : null,
        documents: await Promise.all(documents.map(fileToPayload))
      });
      setName("");
      setTagline("");
      setPrompt("");
      setSkillFile(null);
      setDocuments([]);
      onClose();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : editing
            ? "更新分身失败"
            : "创建分身失败"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="create-twin-modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <span className="eyebrow">{editing ? "EDIT TWIN" : "CREATE TWIN"}</span>
            <h2>{editing ? `编辑${twin?.name}` : "创建新分身"}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>

        <div className="modal-grid">
          <label>
            <span>分身名称</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：投顾分身"
            />
          </label>
          <label>
            <span>分身定位</span>
            <input
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              placeholder="例如：财报与行情分析"
            />
          </label>
        </div>

        <label className="modal-field">
          <span>Prompt</span>
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="写清楚这个分身的角色、边界、输出格式和注意事项..."
            rows={7}
          />
        </label>

        <div className="upload-grid">
          <label className="upload-card">
            <Upload size={18} />
            <span>上传 Skill</span>
            <small>
              {skillFile?.name ??
                (editing && twin?.skill
                  ? "已绑定 Skill；重新上传会覆盖"
                  : "支持 .md/.txt，未上传则用 Prompt 自动生成")}
            </small>
            <input
              type="file"
              accept=".md,.txt"
              onChange={(event) =>
                setSkillFile(event.currentTarget.files?.[0] ?? null)
              }
            />
          </label>
          <label className="upload-card">
            <Upload size={18} />
            <span>上传多个文档</span>
            <small>
              {documents.length
                ? `${documents.length} 个文件已选择`
                : editing
                  ? `已保留 ${twin?.documentCount ?? 0} 个文档；可追加或同名覆盖`
                  : "PDF/Word/Excel/Markdown 等资料"}
            </small>
            <input
              type="file"
              multiple
              onChange={(event) =>
                setDocuments(Array.from(event.currentTarget.files ?? []))
              }
            />
          </label>
        </div>

        {error && <p className="modal-error">{error}</p>}

        <div className="modal-actions">
          <button type="button" onClick={onClose}>取消</button>
          <button type="button" onClick={submit} disabled={saving}>
            {saving
              ? editing
                ? "保存中..."
                : "创建中..."
              : editing
                ? "保存修改"
                : "创建分身"}
          </button>
        </div>
      </section>
    </div>
  );
}

async function fileToPayload(file: File) {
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
