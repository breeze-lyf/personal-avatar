import type { OntologyModel } from "./dbml";

export interface AgentFinding {
  name: string;
  status: "completed";
  finding: string;
}

export interface OntologyAnalysis {
  summary: string;
  agents: AgentFinding[];
  entities: string[];
  relations: Array<{
    source: string;
    target: string;
    meaning: string;
  }>;
  semanticIssues: string[];
  recommendations: string[];
  memoryCandidate: string;
  mode: "live" | "fallback";
}

export function createFallbackAnalysis(
  _message: string,
  model: OntologyModel
): OntologyAnalysis {
  const known = new Set(model.tables.map((table) => table.id));
  const entities = [
    "customer",
    "sales_contract",
    "sales_order",
    "production_order",
    "project_bom",
    "purchase_plan",
    "purchase_order",
    "inventory_txn",
    "shipment",
    "receipt"
  ].filter((id) => known.has(id));

  return {
    mode: "fallback",
    summary:
      "生产订单是希屋非标制造业务的核心对象，它把销售订单、BOM、采购、库存、生产、发货和财务凭证串成一条可追溯链路。",
    agents: [
      {
        name: "Chief Agent",
        status: "completed",
        finding: "将任务拆分为业务对象识别、关系分析和语义口径检查。"
      },
      {
        name: "本体建模 Agent",
        status: "completed",
        finding: "识别主数据、销售、项目、BOM、采购、库存、生产交付和财务八类业务对象。"
      },
      {
        name: "图谱关系 Agent",
        status: "completed",
        finding: "确认 production_order_no 是跨模块关联和项目成本追溯的关键业务标识。"
      },
      {
        name: "语义对齐 Agent",
        status: "completed",
        finding: "发现项目、订单、生产订单在不同环节可能被混用，需要建立统一对象定义。"
      }
    ],
    entities,
    relations: [
      {
        source: "sales_order",
        target: "production_order",
        meaning: "销售订单驱动生产订单"
      },
      {
        source: "production_order",
        target: "project_bom",
        meaning: "生产订单拥有项目 BOM"
      },
      {
        source: "production_order",
        target: "purchase_order",
        meaning: "采购围绕生产订单归集"
      },
      {
        source: "production_order",
        target: "inventory_txn",
        meaning: "库存流水按生产订单追溯"
      }
    ],
    semanticIssues: [
      "customer_project_no、project_name 与 production_order_no 的业务边界需要明确。",
      "material_scope 在物料、BOM 和采购计划中重复出现，应统一枚举和定义。",
      "order_status 分布在销售订单、生产订单和采购订单中，需要分域命名。"
    ],
    recommendations: [
      "把生产订单定义为交付与成本链路的聚合根。",
      "建立客户、合同、销售订单、生产订单的标准关系与唯一标识规则。",
      "为项目、订单、批次和工单建立分层术语表，并由语义对齐 Agent 持续维护。"
    ],
    memoryCandidate:
      "希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。"
  };
}
