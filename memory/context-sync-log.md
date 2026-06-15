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

## 2026-06-10T07:07:28.235Z

- 状态：已同步
- 模式：live
- 新增知识：production_order_no是制造项目的唯一主键，贯穿销售订单、项目BOM、采购计划、生产工单、交付批次、库存流水、发货和回款八大核心环节，是希屋数字制造业务本体的核心实体。以production_order为锚点向前可追溯销售合同和客户信息，向后可分发至采购、生产、交付、财务四大执行链路，形成“合同-订单-工单-批次-发货-回款”的端到端闭环。
- 实体索引：customer、sales_order、sales_contract、production_order、delivery_batch、project_bom、bom_line、bom_change、purchase_plan、purchase_order、inventory_txn、work_order、shipment、receipt、material

## 2026-06-10T11:37:32.506Z

- 状态：已同步
- 模式：fallback
- 新增知识：希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。
- 实体索引：customer、sales_contract、sales_order、production_order、project_bom、purchase_plan、purchase_order、inventory_txn、shipment、receipt

## 2026-06-10T11:39:18.619Z

- 状态：已同步
- 模式：live
- 新增知识：production_order 是希屋模型的核心枢纽，承接 sales_order 并通过 production_order_no 贯穿采购（purchase_plan/purchase_order）、生产（work_order）、库存（inventory_txn）、交付（delivery_batch/shipment）和财务（receipt）全链路。关键风险点：主外键冗余、batch_id 与 batch_no 语义混淆、BOM 版本管理缺失、采购类型口径未统一。
- 实体索引：customer、sales_order、production_order、delivery_batch、project_bom、purchase_plan、purchase_order、work_order、shipment、receipt、material、inventory_txn

## 2026-06-10T12:13:39.686Z

- 状态：已同步
- 模式：fallback
- 新增知识：希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。
- 实体索引：customer、sales_contract、sales_order、production_order、project_bom、purchase_plan、purchase_order、inventory_txn、shipment、receipt

## 2026-06-10T12:13:57.768Z

- 状态：已同步
- 模式：fallback
- 新增知识：希屋本体建模应以生产订单为聚合根，并优先统一项目、订单、物料范围和状态口径。
- 实体索引：customer、sales_contract、sales_order、production_order、project_bom、purchase_plan、purchase_order、inventory_txn、shipment、receipt

## 2026-06-10T12:45:58.394Z

- 状态：已同步
- 模式：live
- 新增知识：
- 实体索引：无

