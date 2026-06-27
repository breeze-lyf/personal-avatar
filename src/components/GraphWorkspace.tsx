import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ActivityRecord,
  OntologyTable,
  ProjectResponse,
  TwinSummary
} from "../types";
import { NodeDrawer } from "./NodeDrawer";
import { PersonalHub } from "./PersonalHub";

interface GraphWorkspaceProps {
  project: ProjectResponse;
  twin: TwinSummary;
  focusEntities: string[];
  loading: boolean;
  latestActivity: ActivityRecord | null;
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
  twin,
  focusEntities,
  loading,
  latestActivity
}: GraphWorkspaceProps) {
  const graphProject = useMemo(
    () => (twin.view === "graph" ? project : buildTwinRuntimeProject(twin)),
    [project, twin]
  );
  const isRuntimeGraph = twin.view !== "graph";
  const focusKey = focusEntities.join("|");
  const focusedIds = useMemo(() => new Set(focusEntities), [focusKey]);
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<import("@antv/g6").Graph | null>(null);
  const [scope, setScope] = useState("核心链路");
  const [selected, setSelected] = useState<OntologyTable | null>(null);
  const categories = useMemo(
    () => ["核心链路", "全部对象", ...new Set(graphProject.project.tables.map((item) => item.category))],
    [graphProject]
  );

  useEffect(() => {
    setScope("核心链路");
    setSelected(null);
  }, [twin.id]);

  const visibleTables = useMemo(() => {
    if (scope === "全部对象") return graphProject.project.tables;
    if (scope === "核心链路") {
      if (isRuntimeGraph) return graphProject.project.tables;
      return graphProject.project.tables.filter(
        (table) => table.isCore || coreIds.has(table.id)
      );
    }
    return graphProject.project.tables.filter((table) => table.category === scope);
  }, [graphProject, isRuntimeGraph, scope]);

  const visibleIds = useMemo(
    () => new Set(visibleTables.map((table) => table.id)),
    [visibleTables]
  );

  const visibleRelationships = useMemo(
    () =>
      graphProject.project.relationships.filter(
        (relation) =>
          visibleIds.has(relation.source) && visibleIds.has(relation.target)
      ),
    [graphProject, visibleIds]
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
              ...runtimeNodePosition(table.id, isRuntimeGraph),
              fill: table.isCore ? "#20c7b2" : table.color,
              stroke: focusedIds.has(table.id) ? "#f7d27d" : "#ffffff",
              lineWidth: focusedIds.has(table.id) ? 4 : 1.5,
              shadowBlur: table.isCore || focusedIds.has(table.id) ? 22 : 8,
              shadowColor: table.isCore ? "#20c7b2" : table.color
            }
          })),
          edges: visibleRelationships.map((relation) => ({
            id: relation.id,
            source: relation.source,
            target: relation.target,
            style: {
              stroke:
                focusedIds.has(relation.source) &&
                focusedIds.has(relation.target)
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
              datum.id === graphProject.project.coreObject ? 58 : 44,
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
          ...(isRuntimeGraph
            ? { type: "preset" }
            : {
                type: "d3-force",
                link: { distance: 105, strength: 0.7 },
                manyBody: { strength: -330 },
                collide: { radius: 42 }
              })
        },
        behaviors: ["drag-canvas", "zoom-canvas", "drag-element"]
      });

      graph.on("node:click", (event: any) => {
        const id = String(event.target?.id ?? event.target?.get?.("id") ?? "");
        setSelected(graphProject.project.tables.find((table) => table.id === id) ?? null);
      });
      void graph.render();
      graphRef.current = graph;
    });

    return () => {
      cancelled = true;
      graphRef.current?.destroy();
      graphRef.current = null;
    };
  }, [focusedIds, graphProject, isRuntimeGraph, visibleRelationships, visibleTables]);

  const inbound = selected
    ? graphProject.project.relationships.filter((item) => item.target === selected.id).length
    : 0;
  const outbound = selected
    ? graphProject.project.relationships.filter((item) => item.source === selected.id).length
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

      <PersonalHub latestActivity={latestActivity} />

      <div className="metrics">
        <div><strong>{graphProject.stats.entities}</strong><span>{isRuntimeGraph ? "分身节点" : "当前项目对象"}</span></div>
        <div><strong>{graphProject.stats.relations}</strong><span>{isRuntimeGraph ? "运行链路" : "当前项目关系"}</span></div>
        <div><strong>{graphProject.stats.categories}</strong><span>{isRuntimeGraph ? "上下文类型" : "业务对象分类"}</span></div>
      </div>

      <div className={`graph-card ${loading ? "is-thinking" : ""}`}>
        <div className="graph-header">
          <div>
            <span className="eyebrow light">
              {isRuntimeGraph ? "CURRENT TWIN · RUNTIME MAP" : "CURRENT PROJECT · ONTOLOGY MAP"}
            </span>
            <h2>{isRuntimeGraph ? `${twin.name}运行图谱` : "希屋非标制造业务本体"} <small>{isRuntimeGraph ? "当前分身" : "真实项目"}</small></h2>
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
          <strong>
            {isRuntimeGraph ? `核心运行时：${twin.name}` : "核心聚合根：生产订单"}
          </strong>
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

function buildTwinRuntimeProject(twin: TwinSummary): ProjectResponse {
  const hasSkill = Boolean(twin.skill);
  const isMaterialSelection = twin.name.includes("材料选型");
  const isDreamAlchemist = twin.id === "dream-alchemist";
  const isTemporalEcho = twin.id === "temporal-echo";
  const tables = isMaterialSelection
    ? buildMaterialSelectionNodes()
    : isDreamAlchemist
      ? buildDreamAlchemistNodes()
      : isTemporalEcho
        ? buildTemporalEchoNodes()
        : twin.id === "product-manager"
          ? buildProductManagerRuntimeNodes(hasSkill, twin.outputLabel)
          : buildDefaultRuntimeNodes(twin, hasSkill);
  const relationships = isMaterialSelection
    ? buildMaterialSelectionRelationships()
    : isDreamAlchemist
      ? buildDreamAlchemistRelationships()
      : isTemporalEcho
        ? buildTemporalEchoRelationships()
        : [
            edge("message", "prompt"),
            edge("prompt", "hermes"),
            edge("skill", "hermes"),
            edge("attachments", "project_context"),
            edge("project_context", "hermes"),
            edge("hermes", "output"),
            edge("output", "memory")
          ];
  const coreObject = isMaterialSelection
    ? "selection_engine"
    : isDreamAlchemist
      ? "alchemy_core"
      : isTemporalEcho
        ? "echo_core"
        : "hermes";
  return {
    project: {
      projectName: `${twin.id}_runtime`,
      coreObject,
      tables,
      relationships
    },
    stats: {
      entities: tables.length,
      relations: relationships.length,
      categories: new Set(tables.map((table) => table.category)).size
    },
    memory: null
  };
}

function buildMaterialSelectionNodes(): OntologyTable[] {
  return [
    node("requirement", "生产需求", "输入", "#2E74B5", false, [
      field("part", "text", "产品或零件名称"),
      field("quantity_due", "text", "数量、预算和交期")
    ]),
    node("constraints", "环境与载荷约束", "输入", "#347CB8", false, [
      field("environment", "text", "户外、潮湿、清洗、盐雾或食品环境"),
      field("load_temperature", "text", "载荷、温度、耐磨与接触介质")
    ]),
    node("material_catalog", "材料性能库", "知识", "#367B3F", false, [
      field("properties", "xlsx", "强度、密度、耐腐蚀、耐温和典型用途"),
      field("risk_note", "xlsx", "材料限制和风险提示")
    ]),
    node("process_capability", "工艺能力库", "知识", "#438A58", false, [
      field("process", "xlsx", "激光、折弯、焊接、CNC、注塑等"),
      field("limits", "xlsx", "厚度、尺寸、公差和禁忌")
    ]),
    node("supplier_inventory", "库存价格与交期", "供应", "#4F9568", false, [
      field("stock_price", "xlsx", "库存、MOQ 和报价"),
      field("lead_time", "xlsx", "采购交期和供应状态")
    ]),
    node("compliance_risk", "证书与风险校验", "供应", "#9A6A18", false, [
      field("certificates", "xlsx", "材质证明、RoHS、FDA、LFGB"),
      field("risk", "rule", "腐蚀、食品接触、维护和供应风险")
    ]),
    node("selection_engine", "MiniMax 选型决策", "决策", "#20c7b2", true, [
      field("scoring", "agent", "性能、工艺、成本、交期和风险加权"),
      field("evidence", "agent", "引用附件证据形成透明结论")
    ]),
    node("recommendation", "首选 / 备选 / 不推荐", "输出", "#0F6F8F", false, [
      field("primary", "markdown", "首选材料及选择理由"),
      field("alternatives", "markdown", "备选条件和不推荐原因")
    ]),
    node("production_spec", "生产采购建议", "输出", "#2864A8", false, [
      field("process_route", "text", "加工路线和表面处理"),
      field("purchase_note", "text", "规格、证书和采购确认项")
    ]),
    node("selection_memory", "选型经验回灌", "回灌", "#6F4AA1", false, [
      field("case", "memory", "需求、材料、理由和风险形成案例"),
      field("reuse", "memory", "供下一次相似选型复用")
    ])
  ];
}

function buildMaterialSelectionRelationships() {
  return [
    edge("requirement", "constraints"),
    edge("constraints", "selection_engine"),
    edge("material_catalog", "selection_engine"),
    edge("process_capability", "selection_engine"),
    edge("supplier_inventory", "compliance_risk"),
    edge("compliance_risk", "selection_engine"),
    edge("selection_engine", "recommendation"),
    edge("recommendation", "production_spec"),
    edge("recommendation", "selection_memory"),
    edge("production_spec", "selection_memory")
  ];
}

function buildDreamAlchemistNodes(): OntologyTable[] {
  return [
    node("dream_fragment", "梦境碎片", "潜识", "#b14bff", false, [
      field("imagery", "text", "梦中出现的画面、场景与人物"),
      field("residue", "text", "醒来残留的情绪与感觉")
    ]),
    node("subconscious_signal", "潜意识信号", "潜识", "#7d3cff", false, [
      field("recurring", "text", "反复出现的母题与符号"),
      field("tension", "text", "梦中潜藏的冲突或渴望")
    ]),
    node("archetype_lens", "原型透镜", "解析", "#ff4bd1", false, [
      field("jung", "lens", "荣格原型映射"),
      field("culture", "lens", "文化与神话符号库")
    ]),
    node("emotion_distiller", "情绪蒸馏器", "解析", "#ff2e88", false, [
      field("tone", "agent", "情绪基调识别"),
      field("arc", "agent", "张力曲线建模")
    ]),
    node("alchemy_core", "MiniMax 炼金核心", "锻造", "#20c7b2", true, [
      field("fusion", "runtime", "融合符号、情绪与原型"),
      field("transmute", "agent", "蒸馏潜意识为创意能量")
    ]),
    node("story_asset", "故事内核", "资产", "#13c2c2", false, [
      field("core", "markdown", "可展开的故事种子"),
      field("conflict", "markdown", "核心冲突与母题")
    ]),
    node("visual_motif", "视觉母题", "资产", "#08979c", false, [
      field("motif", "markdown", "可复用的视觉意象"),
      field("palette", "markdown", "情绪色板与质感")
    ]),
    node("brand_metaphor", "品牌隐喻 / 产品概念", "资产", "#5b8def", false, [
      field("metaphor", "markdown", "可落地的品牌隐喻"),
      field("concept", "markdown", "衍生产品概念")
    ]),
    node("inspiration_memory", "灵感记忆", "回灌", "#6F4AA1", false, [
      field("seed", "memory", "一句话创意种子"),
      field("reuse", "memory", "供后续创作复用")
    ])
  ];
}

function buildDreamAlchemistRelationships() {
  return [
    edge("dream_fragment", "subconscious_signal"),
    edge("dream_fragment", "archetype_lens"),
    edge("subconscious_signal", "archetype_lens"),
    edge("subconscious_signal", "emotion_distiller"),
    edge("archetype_lens", "alchemy_core"),
    edge("emotion_distiller", "alchemy_core"),
    edge("alchemy_core", "story_asset"),
    edge("alchemy_core", "visual_motif"),
    edge("alchemy_core", "brand_metaphor"),
    edge("story_asset", "inspiration_memory"),
    edge("visual_motif", "inspiration_memory"),
    edge("brand_metaphor", "inspiration_memory")
  ];
}

function buildTemporalEchoNodes(): OntologyTable[] {
  return [
    node("decision_point", "决策分叉点", "锚点", "#f7d27d", false, [
      field("context", "text", "当时的处境与约束"),
      field("choice", "text", "实际做出的选择")
    ]),
    node("hidden_variable", "隐藏变量", "回溯", "#4f9568", false, [
      field("factor", "text", "被忽视的关键因素"),
      field("signal", "text", "事后才显现的信号")
    ]),
    node("causal_chain", "真实因果链", "回溯", "#367bb8", false, [
      field("nodes", "graph", "从决策到现状的因果节点"),
      field("turning", "text", "关键转折点")
    ]),
    node("echo_core", "MiniMax 时间引擎", "推演", "#20c7b2", true, [
      field("simulate", "runtime", "基于事实推演平行分支"),
      field("weight", "agent", "为每条时间线评估可信度")
    ]),
    node("timeline_a", "平行时间线 A", "分支", "#2e74b5", false, [
      field("branch", "markdown", "若选择 A 的因果分叉"),
      field("confidence", "rule", "可信度评级与依据")
    ]),
    node("timeline_b", "平行时间线 B", "分支", "#1f4e79", false, [
      field("branch", "markdown", "若选择 B 的因果分叉"),
      field("confidence", "rule", "可信度评级与依据")
    ]),
    node("timeline_c", "平行时间线 C", "分支", "#5b8def", false, [
      field("branch", "markdown", "若选择 C 的因果分叉"),
      field("confidence", "rule", "可信度评级与依据")
    ]),
    node("decision_echo", "决策回响", "原则", "#9a6a18", false, [
      field("principle", "markdown", "可迁移的判断原则"),
      field("trigger", "text", "未来何时复用")
    ]),
    node("decision_memory", "决策记忆", "回灌", "#6F4AA1", false, [
      field("case", "memory", "复盘案例归档"),
      field("reuse", "memory", "供未来决策检索")
    ])
  ];
}

function buildTemporalEchoRelationships() {
  return [
    edge("decision_point", "hidden_variable"),
    edge("decision_point", "causal_chain"),
    edge("hidden_variable", "causal_chain"),
    edge("causal_chain", "echo_core"),
    edge("decision_point", "echo_core"),
    edge("echo_core", "timeline_a"),
    edge("echo_core", "timeline_b"),
    edge("echo_core", "timeline_c"),
    edge("timeline_a", "decision_echo"),
    edge("timeline_b", "decision_echo"),
    edge("timeline_c", "decision_echo"),
    edge("decision_echo", "decision_memory")
  ];
}

function buildProductManagerRuntimeNodes(
  hasSkill: boolean,
  outputLabel: string
): OntologyTable[] {
  return [
    node("message", "会议纪要/需求输入", "输入", "#2E74B5", false, [
      field("meeting_notes", "text", "客户会议、访谈记录或零散想法"),
      field("business_goal", "text", "本次要解决的业务目标")
    ]),
    node("prompt", "PRD 生成 Prompt", "配置", "#1F4E79", false, [
      field("role", "text", "产品经理分身的角色设定"),
      field("output_rules", "markdown", "范围、结构、验收口径")
    ]),
    node("skill", hasSkill ? "meeting-to-PRD Skill" : "默认 PRD Skill", "配置", "#367B3F", false, [
      field("workflow", "skill", "会议纪要到 PRD 的执行流程"),
      field("checklist", "json", "角色、需求、页面、字段、验收项")
    ]),
    node("attachments", "参考文档/附件", "知识", "#3F7D5A", false, [
      field("documents", "files", "上传的方案、截图、表格或客户资料"),
      field("constraints", "text", "文档中的约束与口径")
    ]),
    node("project_context", "项目上下文", "知识", "#4D8A63", false, [
      field("project", "context", "当前项目空间"),
      field("memory", "context", "最近回灌与历史产物")
    ]),
    node("hermes", "MiniMax 数字分身运行时", "运行时", "#20c7b2", true, [
      field("model_context", "runtime", "合并 Prompt、Skill、附件和项目上下文"),
      field("execution", "agent", "调用 MiniMax 完成推理与产出")
    ]),
    node("output", outputLabel, "输出", "#0F6F8F", false, [
      field("prd", "markdown/doc", "PRD、方案或需求清单"),
      field("open_questions", "list", "待确认问题")
    ]),
    node("memory", "回灌记录", "输出", "#6F4AA1", false, [
      field("summary", "text", "本次产出的摘要"),
      field("reuse", "memory", "供下次分身对话继续使用")
    ])
  ];
}

function buildDefaultRuntimeNodes(
  twin: TwinSummary,
  hasSkill: boolean
): OntologyTable[] {
  return [
    node("message", "用户消息", "输入", "#2E74B5", false, [
      field("task", "text", "用户本次要分身处理的任务")
    ]),
    node("prompt", "分身 Prompt", "配置", "#1F4E79", false, [
      field("identity", "text", "分身身份、风格和目标")
    ]),
    node("skill", hasSkill ? "Skill" : "默认 Skill", "配置", "#367B3F", false, [
      field("workflow", "skill", "该分身绑定的能力流程")
    ]),
    node("attachments", "附件上下文", "知识", "#3F7D5A", false, [
      field("files", "files", "用户上传的补充资料")
    ]),
    node("project_context", "项目上下文", "知识", "#4D8A63", false, [
      field("project", "context", "当前项目与历史回灌")
    ]),
    node("hermes", "MiniMax 数字分身运行时", "运行时", "#20c7b2", true, [
      field("execution", "agent", "合并上下文后由 MiniMax 执行")
    ]),
    node("output", twin.outputLabel, "输出", "#0F6F8F", false, [
      field("result", "markdown", "分身输出结果")
    ]),
    node("memory", "最近回灌", "输出", "#6F4AA1", false, [
      field("summary", "text", "可复用的上下文摘要")
    ])
  ];
}

function node(
  id: string,
  label: string,
  category: string,
  color: string,
  isCore = false,
  fields: OntologyTable["fields"] = []
): OntologyTable {
  return {
    id,
    label,
    category,
    color,
    fields,
    isCore
  };
}

function field(
  name: string,
  type: string,
  note: string
): OntologyTable["fields"][number] {
  return {
    name,
    type,
    note,
    primaryKey: false
  };
}

function runtimeNodePosition(id: string, enabled: boolean) {
  if (!enabled) return {};
  const positions: Record<string, { x: number; y: number }> = {
    message: { x: 120, y: 160 },
    prompt: { x: 285, y: 120 },
    skill: { x: 285, y: 245 },
    attachments: { x: 120, y: 340 },
    project_context: { x: 285, y: 365 },
    hermes: { x: 500, y: 245 },
    output: { x: 725, y: 255 },
    memory: { x: 725, y: 385 },
    requirement: { x: 95, y: 130 },
    constraints: { x: 245, y: 130 },
    material_catalog: { x: 120, y: 285 },
    process_capability: { x: 285, y: 330 },
    supplier_inventory: { x: 120, y: 430 },
    compliance_risk: { x: 310, y: 450 },
    selection_engine: { x: 500, y: 275 },
    recommendation: { x: 700, y: 175 },
    production_spec: { x: 775, y: 330 },
    selection_memory: { x: 680, y: 465 },
    dream_fragment: { x: 95, y: 150 },
    subconscious_signal: { x: 110, y: 330 },
    archetype_lens: { x: 290, y: 175 },
    emotion_distiller: { x: 300, y: 360 },
    alchemy_core: { x: 500, y: 275 },
    story_asset: { x: 715, y: 130 },
    visual_motif: { x: 770, y: 275 },
    brand_metaphor: { x: 715, y: 420 },
    inspiration_memory: { x: 530, y: 470 },
    decision_point: { x: 110, y: 270 },
    hidden_variable: { x: 270, y: 130 },
    causal_chain: { x: 300, y: 410 },
    echo_core: { x: 470, y: 270 },
    timeline_a: { x: 670, y: 110 },
    timeline_b: { x: 700, y: 270 },
    timeline_c: { x: 670, y: 430 },
    decision_echo: { x: 850, y: 270 },
    decision_memory: { x: 560, y: 480 }
  };
  return positions[id] ?? {};
}

function edge(source: string, target: string) {
  return {
    id: `${source}-${target}`,
    source,
    target,
    sourceField: "out",
    targetField: "in",
    cardinality: "one-to-many"
  };
}
