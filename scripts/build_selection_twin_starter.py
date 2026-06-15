from __future__ import annotations

from datetime import date
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "materials" / "selection-twin-starter" / "excels"

HEADER_FILL = PatternFill("solid", fgColor="1F4E79")
SUB_FILL = PatternFill("solid", fgColor="D9EAF7")
WHITE = "FFFFFF"


def style_sheet(ws, freeze="A2"):
    ws.freeze_panes = freeze
    ws.sheet_view.showGridLines = False
    for cell in ws[1]:
        cell.fill = HEADER_FILL
        cell.font = Font(color=WHITE, bold=True)
        cell.alignment = Alignment(horizontal="center", vertical="center")
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(vertical="top", wrap_text=True)
    for column_cells in ws.columns:
        max_len = max(len(str(cell.value or "")) for cell in column_cells)
        ws.column_dimensions[get_column_letter(column_cells[0].column)].width = min(
            max(max_len + 2, 10), 36
        )
    ws.auto_filter.ref = ws.dimensions


def save_workbook(wb: Workbook, filename: str):
    path = OUT / filename
    wb.save(path)
    loaded = load_workbook(path, data_only=False)
    assert loaded.sheetnames, f"{filename} not readable"
    return path


def build_material_catalog():
    wb = Workbook()
    ws = wb.active
    ws.title = "MaterialCatalog"
    headers = [
        "material_code",
        "material_name",
        "category",
        "grade_spec",
        "density_g_cm3",
        "tensile_strength_mpa",
        "yield_strength_mpa",
        "hardness",
        "corrosion_resistance_1_5",
        "food_contact_ok",
        "max_service_temp_c",
        "machinability_1_5",
        "weldability_1_5",
        "surface_treatment",
        "reference_price_rmb_kg",
        "min_thickness_mm",
        "max_thickness_mm",
        "typical_use",
        "risk_note",
    ]
    rows = [
        ["SUS304", "不锈钢 304", "不锈钢", "2B/拉丝/镜面", 7.93, 520, 205, "HV 160", 4, "是", 870, 3, 5, "拉丝、抛光、钝化", 24, 0.5, 12, "食品设备外壳、湿区防护罩、清洗环境", "含氯环境长期使用需评估点蚀风险"],
        ["SUS316L", "不锈钢 316L", "不锈钢", "2B/BA", 8.00, 485, 170, "HV 150", 5, "是", 870, 3, 5, "抛光、钝化、电解抛光", 36, 0.5, 10, "盐雾、化工、食品接触和高腐蚀环境", "成本较高，采购周期通常长于 304"],
        ["Q235B", "碳钢 Q235B", "碳钢", "热轧/冷轧", 7.85, 370, 235, "HB 120", 1, "否", 350, 4, 5, "喷粉、喷漆、镀锌", 5.2, 1.0, 20, "普通机架、底座、低腐蚀室内结构件", "必须做表面防腐；食品和潮湿环境慎用"],
        ["SPCC", "冷轧钢 SPCC", "碳钢", "冷轧板", 7.85, 320, 180, "HB 100", 1, "否", 250, 4, 4, "喷粉、电泳、镀锌", 6.1, 0.5, 3, "薄板外罩、室内电控箱、轻载钣金", "边角和孔位需做好防锈处理"],
        ["AL5052", "铝合金 5052-H32", "铝合金", "H32 板材", 2.68, 230, 193, "HB 60", 3, "可评估", 150, 4, 3, "阳极氧化、喷砂、喷粉", 22, 0.8, 8, "轻量化外壳、罩壳、户外箱体", "焊接后强度和外观需评估"],
        ["AL6061", "铝合金 6061-T6", "铝合金", "T6 型材/板材", 2.70, 310, 276, "HB 95", 3, "可评估", 170, 5, 2, "阳极氧化、硬质氧化、喷粉", 26, 2, 80, "CNC 件、支架、导轨、结构连接块", "折弯性能差，不适合小半径钣金折弯"],
        ["POM", "赛钢 POM", "工程塑料", "白/黑板棒", 1.41, 65, 55, "M80", 2, "可评估", 100, 5, 1, "CNC 加工", 32, 3, 80, "耐磨滑块、导向件、低摩擦零件", "不适合高温和强酸强碱环境"],
        ["PA66GF30", "尼龙 PA66+30%GF", "工程塑料", "黑色改性料", 1.35, 150, 110, "M90", 2, "否", 140, 3, 1, "注塑、CNC 小批量", 38, 2, 50, "高强度塑胶支架、绝缘结构件", "吸水后尺寸变化，精密件需预留公差"],
        ["PC", "聚碳酸酯 PC", "工程塑料", "透明/阻燃", 1.20, 60, 55, "M70", 2, "可评估", 120, 3, 1, "CNC、热弯、注塑", 28, 1, 20, "透明观察窗、防护罩、轻载罩壳", "易划伤，可加硬化涂层"],
        ["ABS", "ABS 工程塑料", "工程塑料", "阻燃/普通", 1.05, 45, 38, "R100", 1, "否", 85, 4, 1, "注塑、喷漆、电镀", 18, 1, 8, "手板外壳、低温低载保护件", "耐候性较弱，户外需谨慎"],
        ["HDPE", "高密度聚乙烯 HDPE", "工程塑料", "板材", 0.95, 30, 25, "D65", 3, "可评估", 80, 4, 1, "CNC、焊接", 16, 3, 50, "耐腐蚀衬板、导槽、食品输送接触件", "刚性较低，承重结构慎用"],
        ["45STEEL", "45# 钢", "碳钢", "调质/未调质", 7.85, 600, 355, "HB 200", 1, "否", 400, 5, 3, "发黑、镀铬、热处理", 7.6, 5, 120, "轴、销、承载连接件、耐磨件", "需热处理和防锈，焊接性一般"],
        ["H62", "黄铜 H62", "铜合金", "棒/板", 8.50, 360, 150, "HB 90", 3, "可评估", 200, 5, 2, "抛光、钝化、镀镍", 62, 1, 40, "导电件、装饰件、小型耐腐蚀零件", "材料成本高，承载结构需校核"],
        ["EPDM", "三元乙丙橡胶 EPDM", "橡胶", "黑色/食品级可选", 1.15, 10, 0, "Shore A 60", 4, "可评估", 130, 2, 1, "模压、挤出", 24, 1, 30, "密封条、垫片、户外防水密封", "耐油性差，不适合矿物油介质"],
        ["SILICONE", "硅胶", "橡胶", "食品级/普通", 1.20, 8, 0, "Shore A 50", 4, "是", 200, 2, 1, "模压、挤出", 42, 1, 25, "食品接触密封、耐温垫片、软连接", "撕裂强度一般，结构受力需避免"],
        ["NBR", "丁腈橡胶 NBR", "橡胶", "耐油", 1.25, 12, 0, "Shore A 70", 2, "否", 110, 2, 1, "模压、冲切", 22, 1, 25, "油封、耐油垫片、液压密封", "户外耐候性弱，不适合臭氧暴露"],
    ]
    ws.append(headers)
    for row in rows:
        ws.append(row)
    style_sheet(ws)
    return save_workbook(wb, "01_材料主数据_材料性能与适用场景.xlsx")


def build_process_capability():
    wb = Workbook()
    ws = wb.active
    ws.title = "ProcessCapability"
    headers = [
        "process_id",
        "process_name",
        "compatible_categories",
        "min_thickness_mm",
        "max_thickness_mm",
        "typical_tolerance_mm",
        "min_batch_qty",
        "lead_time_days",
        "cost_driver",
        "max_part_size_mm",
        "required_properties",
        "not_recommended_for",
        "notes",
    ]
    rows = [
        ["P-LASER", "激光切割", "不锈钢;碳钢;铝合金", 0.5, 20, "±0.2", 1, 2, "切割长度+板厚", "3000x1500", "板材", "橡胶;厚塑料", "适合钣金展开件和中小批量"],
        ["P-BEND", "数控折弯", "不锈钢;碳钢;铝合金", 0.5, 8, "±0.5", 1, 2, "折弯刀数+板厚", "2500", "延展性", "AL6061-T6 小半径折弯", "折弯半径和展开系数需提前确认"],
        ["P-WELD", "焊接", "不锈钢;碳钢;铝合金", 1, 20, "±1.0", 1, 3, "焊缝长度+打磨要求", "3000x2000", "可焊性", "多数工程塑料;橡胶", "食品设备需关注焊缝打磨和清洁死角"],
        ["P-CNC", "CNC 加工", "铝合金;碳钢;不锈钢;工程塑料;铜合金", 2, 120, "±0.05", 1, 5, "机时+装夹次数", "1200x600", "可加工性", "薄壁大面积钣金", "适合精密支架、块状件、样件"],
        ["P-TURN", "车削", "碳钢;不锈钢;铝合金;铜合金;工程塑料", 5, 200, "±0.03", 1, 4, "机时+材料直径", "Φ300x800", "棒料或圆件", "板壳件", "轴、套、销、圆柱件优先"],
        ["P-ANODIZE", "阳极氧化", "铝合金", 0.8, 80, "外观处理", 10, 4, "面积+颜色", "2000x1000", "铝材", "不锈钢;碳钢", "提升耐腐蚀和外观，导电区域需遮蔽"],
        ["P-POWDER", "喷粉", "碳钢;铝合金", 0.5, 20, "外观处理", 10, 4, "面积+颜色", "2500x1500", "表面可喷涂", "食品直接接触面", "室内外外壳常用，需确认粉末耐候等级"],
        ["P-POLISH", "食品级抛光/钝化", "不锈钢", 0.5, 12, "Ra 可控", 1, 5, "面积+粗糙度", "2000x1200", "不锈钢", "碳钢;塑料", "食品接触和清洗环境建议使用"],
        ["P-INJECTION", "注塑", "工程塑料;橡胶", 0.8, 6, "±0.15", 1000, 18, "模具+单件重量", "600x400", "热塑性或橡胶配方", "小批量试制", "量产优势明显，小批量优先 CNC/3D 打印"],
        ["P-WATERJET", "水刀切割", "不锈钢;碳钢;铝合金;工程塑料;橡胶", 1, 80, "±0.3", 1, 3, "切割长度+厚度", "3000x2000", "板材", "超精密件", "热影响小，适合厚板和软材料"],
    ]
    ws.append(headers)
    for row in rows:
        ws.append(row)
    style_sheet(ws)
    return save_workbook(wb, "02_工艺能力_材料与加工约束.xlsx")


def build_supplier_inventory():
    wb = Workbook()
    ws = wb.active
    ws.title = "SupplierInventory"
    headers = [
        "supplier_id",
        "supplier_name",
        "region",
        "material_code",
        "grade_spec",
        "stock_kg",
        "moq_kg",
        "lead_time_days",
        "quote_rmb_kg",
        "certificates",
        "quality_score_1_5",
        "delivery_score_1_5",
        "replacement_group",
        "last_update",
        "supply_status",
    ]
    rows = [
        ["S001", "华东不锈钢现货", "上海", "SUS304", "2B 1.0-6.0mm", 4200, 50, 2, 23.5, "材质证明;RoHS", 4.6, 4.4, "SS-FOOD", date(2026, 6, 8), "=IF(F2>=G2,\"可采购\",\"库存不足\")"],
        ["S001", "华东不锈钢现货", "上海", "SUS316L", "2B 1.0-4.0mm", 860, 50, 4, 36.8, "材质证明;RoHS", 4.5, 4.0, "SS-FOOD", date(2026, 6, 8), "=IF(F3>=G3,\"可采购\",\"库存不足\")"],
        ["S002", "苏州钣金材料仓", "苏州", "SPCC", "冷轧 0.8-2.5mm", 6200, 100, 1, 6.0, "材质证明", 4.2, 4.8, "CS-SHEET", date(2026, 6, 7), "=IF(F4>=G4,\"可采购\",\"库存不足\")"],
        ["S002", "苏州钣金材料仓", "苏州", "Q235B", "热轧 2-12mm", 9800, 200, 1, 5.1, "材质证明", 4.0, 4.7, "CS-SHEET", date(2026, 6, 7), "=IF(F5>=G5,\"可采购\",\"库存不足\")"],
        ["S003", "华南铝材中心", "佛山", "AL5052", "H32 1-6mm", 2400, 80, 3, 21.2, "材质证明;SGS", 4.3, 4.1, "AL-LIGHT", date(2026, 6, 9), "=IF(F6>=G6,\"可采购\",\"库存不足\")"],
        ["S003", "华南铝材中心", "佛山", "AL6061", "T6 板/型材", 1800, 100, 4, 25.6, "材质证明;SGS", 4.4, 4.0, "AL-LIGHT", date(2026, 6, 9), "=IF(F7>=G7,\"可采购\",\"库存不足\")"],
        ["S004", "工程塑料快仓", "昆山", "POM", "白/黑板棒", 520, 20, 2, 31.5, "RoHS", 4.0, 4.5, "PLASTIC-WEAR", date(2026, 6, 10), "=IF(F8>=G8,\"可采购\",\"库存不足\")"],
        ["S004", "工程塑料快仓", "昆山", "PC", "透明板 2-10mm", 410, 20, 2, 27.8, "RoHS;阻燃报告可选", 4.1, 4.5, "PLASTIC-COVER", date(2026, 6, 10), "=IF(F9>=G9,\"可采购\",\"库存不足\")"],
        ["S004", "工程塑料快仓", "昆山", "HDPE", "白色板材", 760, 30, 2, 15.8, "食品接触报告可选", 3.9, 4.4, "PLASTIC-CORR", date(2026, 6, 10), "=IF(F10>=G10,\"可采购\",\"库存不足\")"],
        ["S005", "橡胶密封件厂", "宁波", "EPDM", "Shore A 60", 300, 50, 6, 23.0, "RoHS;食品级可定制", 4.2, 3.8, "SEAL", date(2026, 6, 6), "=IF(F11>=G11,\"可采购\",\"库存不足\")"],
        ["S005", "橡胶密封件厂", "宁波", "SILICONE", "食品级 Shore A 50", 180, 30, 7, 43.5, "FDA;LFGB", 4.5, 3.7, "SEAL", date(2026, 6, 6), "=IF(F12>=G12,\"可采购\",\"库存不足\")"],
        ["S006", "精密金属加工材料", "无锡", "45STEEL", "圆钢 Φ20-100", 3500, 100, 2, 7.4, "材质证明", 4.1, 4.4, "SHAFT", date(2026, 6, 8), "=IF(F13>=G13,\"可采购\",\"库存不足\")"],
        ["S006", "精密金属加工材料", "无锡", "H62", "棒/板", 220, 20, 5, 63.0, "材质证明", 4.3, 3.9, "COPPER", date(2026, 6, 8), "=IF(F14>=G14,\"可采购\",\"库存不足\")"],
    ]
    ws.append(headers)
    for row in rows:
        ws.append(row)
    style_sheet(ws)
    ws.column_dimensions["N"].width = 14
    return save_workbook(wb, "03_供应商库存价格_交期与替代组.xlsx")


def build_requirement_cases():
    wb = Workbook()
    ws = wb.active
    ws.title = "RequirementCases"
    headers = [
        "case_id",
        "product_or_part",
        "scenario",
        "environment",
        "contact_medium",
        "load_level",
        "quantity",
        "preferred_process",
        "must_have",
        "nice_to_have",
        "budget_sensitivity_1_5",
        "due_days",
        "recommended_material",
        "alternative_material",
        "selection_reason",
        "risk_checks",
    ]
    rows = [
        ["REQ-001", "食品清洗线防护罩", "湿区设备外罩，需要频繁冲洗", "潮湿;弱碱清洗;食品车间", "水;清洗剂;食品飞溅", "低载", 12, "激光切割+折弯+焊接+抛光", "耐腐蚀;可清洁;食品接触友好", "外观拉丝;交期 10 天内", 3, 10, "SUS304", "SUS316L", "304 平衡成本和食品车间耐腐蚀；若含氯清洗剂频繁使用升级 316L", "确认清洗剂氯离子浓度、焊缝抛光等级、边角清洁死角"],
        ["REQ-002", "户外电控箱外壳", "户外暴晒雨淋，要求轻量化", "户外;雨水;UV", "空气;雨水", "中载", 30, "激光切割+折弯+喷粉", "耐候;防腐;重量低", "外观喷粉;可维护", 4, 14, "AL5052", "SPCC+户外喷粉", "5052 轻量化和耐腐蚀更好；预算敏感时用 SPCC 但防腐风险上升", "确认 IP 等级、喷粉耐候等级、接地导通、铝板折弯半径"],
        ["REQ-003", "导向滑块", "输送线低摩擦导向件", "室内;干摩擦", "纸箱;塑料托盘", "中载", 80, "CNC 加工", "耐磨;低摩擦;尺寸稳定", "噪音低", 2, 7, "POM", "HDPE", "POM 耐磨和尺寸稳定更适合滑块；HDPE 成本低但刚性较弱", "确认负载、速度、温升、是否需要食品接触报告"],
        ["REQ-004", "透明观察窗", "设备侧面观察窗口", "室内;偶发冲击", "空气;粉尘", "低载", 20, "CNC+热弯", "透明;抗冲击;可安装", "阻燃", 3, 8, "PC", "亚克力不在当前库内，需补充", "PC 抗冲击优于普通透明材料，适合防护观察窗", "确认是否需要阻燃等级、表面防刮、清洁剂兼容性"],
        ["REQ-005", "承载连接销", "小型工装夹具旋转连接", "室内;少量油污", "润滑油", "高载", 50, "车削+热处理+发黑", "强度;耐磨;可热处理", "成本可控", 3, 9, "45STEEL", "SUS304", "45# 钢强度和加工性适合承载销；若腐蚀优先可改不锈钢但强度需复核", "确认表面硬度、配合间隙、防锈周期"],
        ["REQ-006", "食品级密封垫", "盖板密封，需接触食品蒸汽", "潮湿;热蒸汽;食品车间", "水蒸气;食品", "低载", 200, "模压/冲切", "食品接触;耐温;密封", "颜色可识别", 2, 12, "SILICONE", "EPDM 食品级", "硅胶耐温和食品接触更稳；EPDM 适合户外防水但食品报告需确认", "确认 FDA/LFGB 报告、压缩永久变形、工作温度"],
    ]
    ws.append(headers)
    for row in rows:
        ws.append(row)
    style_sheet(ws)
    return save_workbook(wb, "04_客户需求样例_选型输入与参考答案.xlsx")


def build_scoring_template():
    wb = Workbook()
    ws = wb.active
    ws.title = "SelectionScore"
    ws["A1"] = "材料选型评分模板"
    ws["A1"].font = Font(size=16, bold=True, color="1F4E79")
    ws.merge_cells("A1:J1")
    ws["A3"] = "客户需求摘要"
    ws["B3"] = "示例：户外电控箱外壳，需轻量化、耐雨淋、14 天内交付，预算中等敏感。"
    ws["A4"] = "评分说明"
    ws["B4"] = "1-5 分，分数越高越适配；总分按权重自动计算。"
    headers = [
        "material_code",
        "material_name",
        "performance_score",
        "process_score",
        "cost_score",
        "lead_time_score",
        "risk_score",
        "weighted_score",
        "recommendation",
        "reason",
    ]
    start = 6
    for col, header in enumerate(headers, 1):
        cell = ws.cell(start, col, header)
        cell.fill = HEADER_FILL
        cell.font = Font(color=WHITE, bold=True)
        cell.alignment = Alignment(horizontal="center")

    candidates = [
        ["AL5052", "铝合金 5052-H32", 4, 4, 3, 4, 4, None, None, "轻量化和耐腐蚀较好，适合户外罩壳"],
        ["SPCC", "冷轧钢 SPCC", 2, 5, 5, 5, 2, None, None, "低成本但户外防腐依赖喷粉和边角保护"],
        ["SUS304", "不锈钢 304", 4, 4, 2, 3, 4, None, None, "耐腐蚀好但重量和成本偏高"],
        ["AL6061", "铝合金 6061-T6", 4, 3, 3, 3, 3, None, None, "适合 CNC/型材，不适合小半径钣金折弯"],
    ]
    weights_row = 3
    for col, weight in zip(range(3, 8), [0.30, 0.20, 0.20, 0.15, 0.15]):
        ws.cell(weights_row, col, weight)
        ws.cell(weights_row, col).number_format = "0%"
    ws["C2"] = "性能权重"
    ws["D2"] = "工艺权重"
    ws["E2"] = "成本权重"
    ws["F2"] = "交期权重"
    ws["G2"] = "风险权重"
    for cell in ws[2][2:7]:
        cell.fill = SUB_FILL
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal="center")

    for r_idx, row in enumerate(candidates, start + 1):
        for c_idx, value in enumerate(row, 1):
            ws.cell(r_idx, c_idx, value)
        ws.cell(r_idx, 8, f"=SUMPRODUCT(C{r_idx}:G{r_idx},$C$3:$G$3)")
        ws.cell(r_idx, 8).number_format = "0.00"
        ws.cell(r_idx, 9, f"=IF(H{r_idx}=MAX($H$7:$H$10),\"首选\",IF(H{r_idx}>=4,\"可选\",\"备选\"))")

    style_sheet(ws, freeze="A6")
    for col in range(3, 8):
        ws.column_dimensions[get_column_letter(col)].width = 14
    ws.column_dimensions["J"].width = 44

    chart = BarChart()
    chart.title = "候选材料加权得分"
    chart.y_axis.title = "Score"
    chart.x_axis.title = "Material"
    data = Reference(ws, min_col=8, min_row=6, max_row=10)
    cats = Reference(ws, min_col=1, min_row=7, max_row=10)
    chart.add_data(data, titles_from_data=True)
    chart.set_categories(cats)
    chart.height = 7
    chart.width = 14
    ws.add_chart(chart, "L6")

    return save_workbook(wb, "05_材料选型评分模板_可编辑权重.xlsx")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    paths = [
        build_material_catalog(),
        build_process_capability(),
        build_supplier_inventory(),
        build_requirement_cases(),
        build_scoring_template(),
    ]
    for path in paths:
        print(path)


if __name__ == "__main__":
    main()
