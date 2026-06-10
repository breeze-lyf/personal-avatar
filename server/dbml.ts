export interface OntologyField {
  name: string;
  type: string;
  note?: string;
  primaryKey: boolean;
}

export interface OntologyTable {
  id: string;
  label: string;
  category: string;
  color: string;
  fields: OntologyField[];
  isCore: boolean;
}

export interface OntologyRelationship {
  id: string;
  source: string;
  target: string;
  sourceField: string;
  targetField: string;
  cardinality: string;
}

export interface OntologyModel {
  tables: OntologyTable[];
  relationships: OntologyRelationship[];
  projectName: string;
  coreObject: string;
}

const labels: Record<string, string> = {
  customer: "客户",
  supplier: "供应商",
  material_category: "物料分类",
  material: "物料",
  payment_terms: "付款条件",
  quotation: "报价",
  sales_contract: "销售合同",
  sales_order: "销售订单",
  production_order: "生产订单",
  delivery_batch: "交付批次",
  project_bom: "项目 BOM",
  bom_line: "BOM 明细",
  bom_change: "BOM 变更",
  purchase_plan: "采购计划",
  purchase_plan_line: "采购计划明细",
  supplier_price: "供应商价格",
  purchase_order: "采购订单",
  purchase_order_line: "采购订单明细",
  warehouse_receipt: "采购入库",
  inventory_txn: "库存流水",
  project_stock: "项目库存",
  common_stock: "通用库存",
  borrow_return: "借用归还",
  work_order: "生产工单",
  work_report: "生产报工",
  piecework_wage: "计件工资",
  quality_inspection: "质量检验",
  shipment: "发货",
  after_sales_ticket: "售后工单",
  invoice_request: "开票申请",
  sales_invoice: "销售发票",
  receipt: "客户回款",
  supplier_invoice: "供应商发票",
  payment_request: "付款申请",
  expense_claim: "费用报销",
  financial_voucher: "财务凭证"
};

const categoryByColor: Record<string, string> = {
  "#2E74B5": "主数据",
  "#1F4E79": "销售",
  "#0F6F8F": "项目",
  "#367B3F": "设计 BOM",
  "#3F7D5A": "采购",
  "#4D8A63": "库存",
  "#9A6A18": "生产交付",
  "#6F4AA1": "财务",
  "#9B6B1F": "财务"
};

function parseFields(body: string): OntologyField[] {
  return body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("//"))
    .reduce<OntologyField[]>((fields, line) => {
      const match = line.match(/^(\w+)\s+([\w()]+)(?:\s+\[(.+)])?/);
      if (!match) return fields;
      const attributes = match[3] ?? "";
      const note = attributes.match(/note:\s*"([^"]+)"/)?.[1];
      fields.push({
        name: match[1],
        type: match[2],
        ...(note ? { note } : {}),
        primaryKey: /\bpk\b/.test(attributes)
      });
      return fields;
    }, []);
}

export function parseDbml(source: string): OntologyModel {
  const tables: OntologyTable[] = [];
  const tablePattern =
    /Table\s+(\w+)\s*(?:\[headercolor:\s*(#[A-Fa-f0-9]{6})])?\s*\{([\s\S]*?)\n\}/g;

  for (const match of source.matchAll(tablePattern)) {
    const id = match[1];
    const color = match[2] ?? "#64748B";
    tables.push({
      id,
      label: labels[id] ?? id,
      category: categoryByColor[color.toUpperCase()] ?? "业务对象",
      color,
      fields: parseFields(match[3]),
      isCore: id === "production_order"
    });
  }

  const relationships: OntologyRelationship[] = [];
  const refPattern =
    /^Ref:\s*(\w+)\.(\w+)\s*([<>\-])\s*(\w+)\.(\w+)\s*$/gm;

  for (const match of source.matchAll(refPattern)) {
    const [, leftTable, leftField, operator, rightTable, rightField] = match;
    const sourceTable = operator === ">" ? rightTable : leftTable;
    const sourceField = operator === ">" ? rightField : leftField;
    const targetTable = operator === ">" ? leftTable : rightTable;
    const targetField = operator === ">" ? leftField : rightField;

    relationships.push({
      id: `${sourceTable}.${sourceField}-${targetTable}.${targetField}`,
      source: sourceTable,
      target: targetTable,
      sourceField,
      targetField,
      cardinality: operator === "-" ? "one-to-one" : "one-to-many"
    });
  }

  return {
    tables,
    relationships,
    projectName:
      source.match(/Project\s+(\w+)/)?.[1] ?? "enterprise_ontology",
    coreObject: "production_order"
  };
}
