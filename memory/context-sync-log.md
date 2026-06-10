# 罗宇锋数字分身回灌日志

## 2026-06-10T05:48:43.274Z

- 状态：已同步
- 模式：fallback
- 新增知识：希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。
- 实体索引：customer、sales_contract、sales_order、production_order、project_bom、purchase_plan、purchase_order、inventory_txn、shipment、receipt

## 2026-06-10T05:49:26.447Z

- 状态：已同步
- 模式：fallback
- 新增知识：希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。
- 实体索引：customer、sales_contract、sales_order、production_order、project_bom、purchase_plan、purchase_order、inventory_txn、shipment、receipt

## 2026-06-10T05:51:12.299Z

- 状态：已同步
- 模式：fallback
- 新增知识：希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。
- 实体索引：customer、sales_contract、sales_order、production_order、project_bom、purchase_plan、purchase_order、inventory_txn、shipment、receipt

## 2026-06-10T05:52:30.481Z

- 状态：已同步
- 模式：fallback
- 新增知识：希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。
- 实体索引：customer、sales_contract、sales_order、production_order、project_bom、purchase_plan、purchase_order、inventory_txn、shipment、receipt

## 2026-06-10T05:54:21.106Z

- 状态：已同步
- 模式：live
- 新增知识：希屋模型核心语义冲突集中在三处：①生产订单编码体系混用no/id导致跨系统追溯断裂；②日期字段plan/comit/actual语义边界模糊影响排产和客户承诺管理；③金额字段amount口径歧义影响财务对账。建议以production_order为锚点，优先标准化其编码规则和日期语义，再向采购和财务链路延伸。
- 实体索引：production_order、delivery_batch、project_bom、purchase_plan、purchase_order、inventory_txn、work_order、shipment、receipt、customer、material、sales_order、sales_contract

## 2026-06-10T05:58:02.921Z

- 状态：已同步
- 模式：live
- 新增知识：production_order是核心聚合根，23条核心关系覆盖销售-设计-采购-生产-交付-财务五大域；存在5类语义断裂需修复：物料分类未接入、付款条件孤立、供应商价格无关联、采购链路bom_id断链、库存分类边界模糊
- 实体索引：production_order、sales_order、delivery_batch、project_bom、purchase_plan、purchase_order、work_order、inventory_txn、shipment、receipt、customer、material、material_category、supplier、sales_contract、payment_terms、supplier_price、purchase_plan_line、purchase_order_line、project_stock、common_stock、work_report、quality_inspection

