import type { OntologyTable } from "../types";

interface NodeDrawerProps {
  node: OntologyTable | null;
  onClose: () => void;
  inbound: number;
  outbound: number;
}

export function NodeDrawer({
  node,
  onClose,
  inbound,
  outbound
}: NodeDrawerProps) {
  if (!node) return null;

  return (
    <div className="node-drawer">
      <div className="drawer-head">
        <div>
          <span className="eyebrow">BUSINESS OBJECT</span>
          <h3>{node.label}</h3>
          <code>{node.id}</code>
        </div>
        <button onClick={onClose} aria-label="关闭">×</button>
      </div>
      <div className="drawer-stats">
        <span>上游 {inbound}</span>
        <span>下游 {outbound}</span>
        <span>{node.category}</span>
      </div>
      <h4>关键属性</h4>
      <div className="field-list">
        {node.fields.slice(0, 8).map((field) => (
          <div className="field-row" key={field.name}>
            <div>
              <strong>{field.name}</strong>
              {field.note && <span>{field.note}</span>}
            </div>
            <code>{field.type}</code>
          </div>
        ))}
      </div>
      {node.isCore && (
        <div className="core-note">
          <strong>核心聚合根</strong>
          <p>该对象贯穿销售、BOM、采购、库存、生产、发货和财务链路。</p>
        </div>
      )}
    </div>
  );
}
