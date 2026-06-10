import type { OntologyModel } from "./dbml";

export function buildOntologyPrompt(
  message: string,
  model: OntologyModel
): string {
  const priorityIds = new Set([
    "customer",
    "sales_contract",
    "sales_order",
    "production_order",
    "delivery_batch",
    "project_bom",
    "material",
    "purchase_plan",
    "purchase_order",
    "inventory_txn",
    "work_order",
    "shipment",
    "receipt"
  ]);
  const objectDirectory = model.tables
    .map((table) => `${table.id}=${table.label}/${table.category}`)
    .join(", ");
  const tables = model.tables
    .filter((table) => priorityIds.has(table.id))
    .map(
      (table) =>
        `${table.id}(${table.label}): ${table.fields
          .slice(0, 5)
          .map((field) => field.name)
          .join(", ")}`
    )
    .join("\n");
  const relationships = model.relationships
    .filter(
      (relation) =>
        priorityIds.has(relation.source) && priorityIds.has(relation.target)
    )
    .map(
      (relation) =>
        `${relation.source}.${relation.sourceField} -> ${relation.target}.${relation.targetField}`
    )
    .join("\n");

  return `你正在协助“罗宇锋数字分身”分析企业业务本体。

用户任务：${message}

四个协作角色：
1. Chief Agent：拆解并汇总任务。
2. 本体建模 Agent：识别业务对象、分类、属性和聚合根。
3. 图谱关系 Agent：识别关键业务关系、链路和影响范围。
4. 语义对齐 Agent：发现同义词、命名混用、字段口径冲突。

项目：${model.projectName}
已知核心对象：${model.coreObject}

全域对象目录：
${objectDirectory}

核心链路对象与关键字段：
${tables}

核心链路关系：
${relationships}

请简洁分析，每项最多 3 条。只返回 JSON，不使用 Markdown。JSON 必须包含：
summary, agents[{name,status,finding}], entities[string],
relations[{source,target,meaning}], semanticIssues[string],
recommendations[string], memoryCandidate。
entities、source、target 必须优先使用上面出现的英文表名。`;
}
