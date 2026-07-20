# RuleEngine Analysis — Cleaned Folder

> **Date**: 2026-07-20
> **Status**: Ready for analysis. BOMExt/pdf-extractor deleted.
> **Strategy**: PDF extraction stays in Python. Rule engine logic (compilation, filtering, DB queries) ports to Java.

---

## 1. File Inventory (After Cleanup)

```
RuleEngine/
├── .env                  # DB creds — points to q2b-engine (same as web-api!)
├── main.py               # Entry point — pdfplumber extraction + rule engine
├── bom_engine.py          # DatabaseBOMRuleEngine — core logic
├── test.py                # Excel electrical data flattener
├── test_llm.py            # MinerU + Ollama LLM extraction (experimental)
├── test.json
├── output_bom.json        # Sample output from BOM engine
├── inputs/
│   ├── MC1.pdf
│   ├── MC2.pdf
│   └── MC3.pdf
└── parsed_outputs/        # MinerU output (from test_llm.py)
    └── MC1/auto/...
```

---

## 2. Architecture

```
PDF File
    │
    ▼
main.py — extract_pdf_text_natively(pdfplumber)
    │
    ▼
main.py — run_dynamic_extraction_pipeline(regex + fallback logic)
    │
    ▼
main.py — DynamicSalesQuoteSchema (Pydantic validation)
    │
    ▼
bom_engine.py — DatabaseBOMRuleEngine(db_connection, extracted_data)
    │
    ├── _parse_tonnage()          — regex from cooling_capacity string
    ├── _parse_voltage_phase()    — returns main_power or default
    ├── resolve_level_1_from_db() — SQL: unit_families → bom_patterns → components
    │                                  → categories → quantities → routings → misys_part_numbers
    └── _evaluate_level_2_rules() — 9 dynamic filter rules
    │
    ▼
output_bom.json
```

---

## 3. Two Extraction Paths

### Path A: main.py (Primary — using pdfplumber)

```python
extract_pdf_text_natively(pdf_path)  # pdfplumber, adaptive page parsing
    ↓
run_dynamic_extraction_pipeline(raw_text)  # regex KV extraction, fallback logic
    ↓
DynamicSalesQuoteSchema.validate()  # Pydantic model
    ↓
DatabaseBOMRuleEngine.resolve_level_1_from_db()
```

### Path B: test_llm.py (Experimental — using MinerU + Ollama)

```python
extract_pdf_to_markdown_via_cli(pdf_path, output_dir, target_md_path)  # mineru CLI
    ↓
run_hybrid_extraction_pipeline(raw_text)  # regex + Ollama LLM qwen2.5:3b
    ↓
HVACExtractionSchema.validate()
```

---

## 4. DatabaseBOMRuleEngine (bom_engine.py)

### 4.1 Field Parsing

```python
_parse_tonnage()       # "10.0-Ton / 35 kW" from "35 kW (10.0 Tons)"
_parse_voltage_phase() # "208/3/60" from "208V / 3-Phase / 60Hz"
```

### 4.2 Unit Family Lookup (SQL)

```sql
SELECT a.id, d.name, b.name, c.name
FROM public.unit_families a
INNER JOIN public.models d ON a.model_id = d.id
INNER JOIN public.sizes b ON a.size_id = b.id
INNER JOIN public.power_supplies c ON a.power_supply_id = c.id
WHERE b.name = %s AND c.name = %s
LIMIT 1;
```

Uses same `q2b-engine` database as web-api.

### 4.3 BOM Pattern Fetch (SQL)

```sql
SELECT bp.id, c.name, cat.name, q.name, r.name, mpn.id, mpn.name, mpn.description
FROM public.bom_patterns bp
INNER JOIN public.bom_configs bc ON bp.bom_config_id = bc.id
INNER JOIN public.components c ON bc.component_id = c.id
LEFT JOIN public.categories cat ON c.category_id = cat.id
LEFT JOIN public.quantities q ON bc.quantity_id = q.id
LEFT JOIN public.routings r ON bc.routing_id = r.id
INNER JOIN public.misys_part_numbers mpn ON bp.misys_part_number_id = mpn.id
WHERE bp.unit_family_id = %s AND bp.is_active = true AND bp.is_deleted = false;
```

### 4.4 Level 2 Dynamic Filter Rules

| Rule # | Component Type | Extraction Field Used | Logic |
|--------|---------------|---------------------|-------|
| 1 | Chilled Water Coil | `cooling_configuration` | Chilled water config → include coil |
| 2 | Valve (2-way/3-way) | `cooling_capacity_control` | Match valve type from text |
| 3 | Supply Fan Assembly | `fan_type` | EC backward-inclined → select EC components |
| 4 | Air Filter (MERV) | `filter_options` + `air_handling_air_pattern` | Match MERV rating + airflow direction |
| 5 | Condensate Pump | `unit_mounted_condensate_pump` + `humidification` | Large profile / plenum / high temp variants |
| 6 | Water Leak Detector | `water_leak_detectors` | Probe/spot vs cable type |
| 7 | Spare Filters | `spare_filters` + `filter_options` | MERV 8 or 13 spare filter |
| 8 | Firestat | `life_safety_options` | If firestat requested |
| 9 | Floor Stand | `floor_stands` | Height match + turning vane option |

All rules use **string matching** (in, startswith, regex) — no JSON predicate engine needed.

---

## 5. .env Configuration

```
DB_HOST=localhost
DB_NAME=q2b-engine     ← Same as web-api!
DB_USER=postgres
DB_PASSWORD=Saazvat@123
DB_PORT=5432
```

RuleEngine uses the **same database** as the Spring Boot app. No database split issue.

---

## 6. Integration Plan

### Port to Java (bom_engine.py → Java services)

| Python | Java | Notes |
|--------|------|-------|
| `DatabaseBOMRuleEngine.__init__()` | `BomRuleEngine` constructor | Inject repositories, accept extracted data DTO |
| `_parse_tonnage()` | `TonnageParser.parse(coolingCapacity)` | Regex → "X.Y-Ton / Z kW" |
| `_parse_voltage_phase()` | `VoltageParser.parse(mainPower)` | String normalize |
| `resolve_level_1_from_db()` | `BomRuleEngine.resolveUnitFamily()` | Use existing JPA repositories |
| `_evaluate_level_2_rules()` | `BomRuleEngine.applyDynamicFilters()` | 9 rules as composable predicates |

### Stay in Python (extraction — main.py)

| Function | Technology | Keep? |
|----------|-----------|-------|
| `extract_pdf_text_natively()` | pdfplumber | ✅ Keep in Python |
| `run_dynamic_extraction_pipeline()` | regex + fallback logic | ✅ Keep in Python |
| `DynamicSalesQuoteSchema` | Pydantic | ✅ Keep in Python |
| `test_llm.py` | MinerU + Ollama | ❌ Experimental, skip |

### Output Contract (what Python extraction returns to Java)

```json
{
  "job_number": "14713",
  "unit_tag": "CRAC-1",
  "model_number": "MCC-012X-3-00HOO-EC-00-D",
  "cooling_configuration": "Chilled Water",
  "cooling_capacity": "12 kW (3.5 Tons)",
  "cooling_capacity_control": "Electronic 3-Way Chilled Water Control Valve",
  "main_power": "208/3/60",
  "filter_options": "4\" Merv-13 Filter",
  "air_handling_air_pattern": "Up-Flow: Free Front Return",
  "fan_type": "Qty (1) EC DD Backward-Inclined Impeller",
  "humidification": "Steam Canister",
  "unit_mounted_condensate_pump": "Large Profile",
  "water_leak_detectors": "Cable Type (25FT)",
  "life_safety_options": "Firestat",
  "floor_stands": "12\" Floor Stand w/ Turning Vane",
  "spare_filters": "Merv 13",
  "refrigerant_type": "R-454B",
  "electrical_data": { ... }
}
```

---

## 7. Key Findings

1. **Same database** — RuleEngine `DB_NAME=q2b-engine` matches web-api. No DB migration needed for the connection. Tables already shared.
2. **No BOMExt dependency** — Clean. Uses only pdfplumber.
3. **Rule logic is string-matching, not JSON predicates** — `_evaluate_level_2_rules()` uses Python `in`, `startswith`, regex. Simpler to port than JSON predicate engine.
4. **SQL queries mirror JPA structure** — `unit_families` → `sizes` → `power_supplies` → `models` → `components` → `categories` → `quantities` → `routings` → `misys_part_numbers`. All use `is_active`/`is_deleted` flags.
5. **test_llm.py is optional** — uses MinerU + Ollama. Can skip for now, use pdfplumber path as primary.
6. **test.py is Excel-specific** — flattens Electrical Data.xlsx for compressor/fan/disconnect/humidifier tables. Separate concern.

---

## 8. Recommended Approach

| Component | Location | Tech |
|-----------|----------|------|
| PDF text extraction | Python standalone or CLI | pdfplumber |
| Field extraction (KV mapping) | Python standalone or CLI | regex + fallback |
| Tonnage/voltage parsing | Java (web-api) | `TonnageParser`, `VoltageParser` |
| Unit family resolution | Java (web-api) | JPA repositories (existing) |
| BOM pattern fetch | Java (web-api) | JPA repositories (existing) |
| Dynamic filter rules | Java (web-api) | `BomRuleEngine.applyDynamicFilters()` |
| API endpoint | Java (web-api) | New `@RestController` |
| Frontend | Angular (web-app) | New/updated components |

**Python side delivers**: extracted KV dict as JSON  
**Java side consumes**: KV dict → resolve unit family → fetch all patterns → apply filter rules → return resolved BOM
