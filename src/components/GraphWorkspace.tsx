import { useEffect, useMemo, useRef, useState } from "react";
import type {
  OntologyTable,
  ProjectResponse
} from "../types";
import { NodeDrawer } from "./NodeDrawer";
import { ProjectShelf } from "./ProjectShelf";

interface GraphWorkspaceProps {
  project: ProjectResponse;
  focusEntities: string[];
  loading: boolean;
}

const coreIds = new Set([
  "customer",
  "sales_contract",
  "sales_order",
  "production_order",
  "delivery_batch",
  "project_bom",
  "bom_line",
  "material",
  "purchase_plan",
  "purchase_order",
  "warehouse_receipt",
  "inventory_txn",
  "work_order",
  "shipment",
  "invoice_request",
  "sales_invoice",
  "receipt"
]);

export function GraphWorkspace({
  project,
  focusEntities,
  loading
}: GraphWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<import("@antv/g6").Graph | null>(null);
  const [scope, setScope] = useState("核心链路");
  const [selected, setSelected] = useState<OntologyTable | null>(null);
  const categories = useMemo(
    () => ["核心链路", "全部对象", ...new Set(project.project.tables.map((item) => item.category))],
    [project]
  );

  const visibleTables = useMemo(() => {
    if (scope === "全部对象") return project.project.tables;
    if (scope === "核心链路") {
      return project.project.tables.filter((table) => coreIds.has(table.id));
    }
    return project.project.tables.filter((table) => table.category === scope);
  }, [project, scope]);

  const visibleIds = useMemo(
    () => new Set(visibleTables.map((table) => table.id)),
    [visibleTables]
  );

  const visibleRelationships = useMemo(
    () =>
      project.project.relationships.filter(
        (relation) =>
          visibleIds.has(relation.source) && visibleIds.has(relation.target)
      ),
    [project, visibleIds]
  );

  useEffect(() => {
    if (!containerRef.current) return;
    graphRef.current?.destroy();
    let cancelled = false;

    void import("@antv/g6").then(({ Graph }) => {
      if (cancelled || !containerRef.current) return;
      const graph = new Graph({
        container: containerRef.current,
        autoFit: "view",
        padding: 34,
        data: {
          nodes: visibleTables.map((table) => ({
            id: table.id,
            data: {
              label: table.label,
              category: table.category
            },
            style: {
              fill: table.isCore ? "#20c7b2" : table.color,
              stroke: focusEntities.includes(table.id) ? "#f7d27d" : "#ffffff",
              lineWidth: focusEntities.includes(table.id) ? 4 : 1.5,
              shadowBlur: table.isCore || focusEntities.includes(table.id) ? 22 : 8,
              shadowColor: table.isCore ? "#20c7b2" : table.color
            }
          })),
          edges: visibleRelationships.map((relation) => ({
            id: relation.id,
            source: relation.source,
            target: relation.target,
            style: {
              stroke:
                focusEntities.includes(relation.source) &&
                focusEntities.includes(relation.target)
                  ? "#f3c76b"
                  : "#38516d",
              lineWidth: 1.4,
              endArrow: true
            }
          }))
        },
        node: {
          type: "circle",
          style: {
            size: (datum: any) =>
              datum.id === project.project.coreObject ? 58 : 44,
            labelText: (datum: any) => datum.data.label,
            labelFill: "#eaf6ff",
            labelFontSize: 11,
            labelFontWeight: 700,
            labelPlacement: "bottom",
            cursor: "pointer"
          }
        },
        edge: {
          type: "line",
          style: {
            opacity: 0.8
          }
        },
        layout: {
          type: "d3-force",
          link: { distance: 105, strength: 0.7 },
          manyBody: { strength: -330 },
          collide: { radius: 42 }
        },
        behaviors: ["drag-canvas", "zoom-canvas", "drag-element"]
      });

      graph.on("node:click", (event: any) => {
        const id = String(event.target?.id ?? event.target?.get?.("id") ?? "");
        setSelected(project.project.tables.find((table) => table.id === id) ?? null);
      });
      void graph.render();
      graphRef.current = graph;
    });

    return () => {
      cancelled = true;
      graphRef.current?.destroy();
      graphRef.current = null;
    };
  }, [focusEntities, project, visibleRelationships, visibleTables]);

  const inbound = selected
    ? project.project.relationships.filter((item) => item.target === selected.id).length
    : 0;
  const outbound = selected
    ? project.project.relationships.filter((item) => item.source === selected.id).length
    : 0;

  return (
    <section className="workspace" id="workspace">
      <div className="workspace-intro panel">
        <div>
          <span className="eyebrow">LUO YUFENG · DIGITAL TWIN</span>
          <h1>把复杂业务，变成清晰的认知地图</h1>
          <p>我的分身能够完成需求分析、方案设计与业务建模，并将每个项目的经验持续回灌。</p>
        </div>
        <div className="task-tabs" aria-label="分身能力">
          <span>需求分析</span>
          <span>方案设计</span>
          <span className="active">本体图谱</span>
        </div>
      </div>

      <ProjectShelf />

      <div className="metrics">
        <div><strong>3</strong><span>项目知识空间</span></div>
        <div><strong>{project.stats.entities}</strong><span>当前项目对象</span></div>
        <div><strong>{project.stats.relations}</strong><span>当前项目关系</span></div>
        <div><strong>86%</strong><span>分身知识成熟度</span></div>
      </div>

      <div className={`graph-card ${loading ? "is-thinking" : ""}`}>
        <div className="graph-header">
          <div>
            <span className="eyebrow light">CURRENT PROJECT · ONTOLOGY MAP</span>
            <h2>希屋非标制造业务本体 <small>项目示例</small></h2>
          </div>
          <div className="graph-legend">
            <span><i className="legend-core" />核心对象</span>
            <span><i className="legend-focus" />AI关注</span>
          </div>
        </div>
        <div className="scope-tabs">
          {categories.map((category) => (
            <button
              className={scope === category ? "active" : ""}
              key={category}
              onClick={() => setScope(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="graph-stage" ref={containerRef} />
        <div className="graph-footer">
          <span>拖动画布 · 滚轮缩放 · 点击节点查看详情</span>
          <strong>核心聚合根：生产订单</strong>
        </div>
        <NodeDrawer
          node={selected}
          inbound={inbound}
          outbound={outbound}
          onClose={() => setSelected(null)}
        />
      </div>
    </section>
  );
}
