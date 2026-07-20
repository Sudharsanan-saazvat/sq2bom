import os
import json
import sys
import argparse
import time
import re
import pdfplumber
import psycopg2
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from tabulate import tabulate

from bom_engine import DatabaseBOMRuleEngine

load_dotenv()

# =====================================================================
# 1. SPECIFICATION DATA CONTRACT LAYER (PYDANTIC)
# =====================================================================
class DynamicSalesQuoteSchema(BaseModel):
    job_number: Optional[str] = Field(None)
    unit_tag: Optional[str] = Field(None)
    model_number: Optional[str] = Field(None)
    cooling_configuration: Optional[str] = Field(None)
    cooling_capacity: Optional[str] = Field(None)
    cooling_capacity_control: Optional[str] = Field(None)
    main_power: Optional[str] = Field(None)
    unit_mounted_heat_type: Optional[str] = Field(None)
    humidification: Optional[str] = Field(None)
    head_pressure_control: Optional[str] = Field(None)
    control: Optional[str] = Field(None)
    bms: Optional[str] = Field(None)
    additional_outputs: Optional[str] = Field(None)
    additional_inputs: Optional[str] = Field(None)
    remote_sensors: Optional[str] = Field(None)
    ahu_main_power_options: Optional[str] = Field(None)
    unit_mounted_condensate_pump: Optional[str] = Field(None)
    filter_options: Optional[str] = Field(None)
    refrigerant_type: Optional[str] = Field(None)
    air_handling_air_pattern: Optional[str] = Field(None)
    piping_connection_location: Optional[str] = Field(None)
    supply_air_plenums: Optional[str] = Field(None)
    floor_stands: Optional[str] = Field(None)
    air_handling_section_vibration_isolators: Optional[str] = Field(None)
    compressor_sound_jackets: Optional[str] = Field(None)
    water_leak_detectors: Optional[str] = Field(None)
    spare_filters: Optional[str] = Field(None)
    chilled_water_control_valve: Optional[str] = Field(None)
    dual_cool_free_cool: Optional[str] = Field(None)
    fan_type: Optional[str] = Field(None)
    life_safety_options: Optional[str] = Field(None)
    electrical_data: Optional[Dict[str, Any]] = Field(default_factory=dict)

# =====================================================================
# 2. ADAPTIVE HYBRID TEXT EXTRACTION ENGINE
# =====================================================================
def extract_pdf_text_natively(pdf_path: str) -> str:
    print(f"⚡ Phase 1a: Extracting PDF layout natively via adaptive page parsing...")
    start_time = time.time()
    processed_content = []
    
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            raw_full = page.extract_text() or ""
            
            if any(x in raw_full for x in ["Electrical Data", "Physical Data", "Connection Data", "Specification"]):
                p_x0, p_y0, p_x1, p_y1 = page.bbox
                true_width = p_x1 - p_x0
                midpoint = p_x0 + (true_width * 0.50)
                
                left_text = page.crop((p_x0, p_y0, midpoint, p_y1)).extract_text(layout=True) or ""
                right_text = page.crop((midpoint, p_y0, p_x1, p_y1)).extract_text(layout=True) or ""
                
                processed_content.append(left_text + "\n" + right_text + "\n" + raw_full)
            else:
                processed_content.append(page.extract_text(layout=True) or raw_full)
                
    print(f"⏱️  Phase 1a Completed in: {time.time() - start_time:.2f} seconds")
    return "\n".join(processed_content)

# =====================================================================
# 3. GLOBAL CLUSTER SCROLLER ENGINE (NO HARDCODED VALUES)
# =====================================================================
def generate_dynamic_kv_map(text: str) -> dict:
    normalized_map = {}
    
    target_fields = {
        "cooling_configuration": "Cooling Configuration",
        "cooling_capacity": "Cooling Capacity",
        "cooling_capacity_control": "Cooling Capacity Control", 
        "main_power": "Main Power",
        "unit_mounted_heat_type": "Unit Mounted Heat Type", 
        "humidification": "Humidification",
        "head_pressure_control": "Head Pressure Control", 
        "control": "Control", 
        "bms": "BMS",
        "additional_outputs": "Additional Outputs",
        "additional_inputs": "Additional Inputs",
        "remote_sensors": "Remote Sensors", 
        "ahu_main_power_options": "AHU Main Power Options",
        "filter_options": "Filter Options", 
        "refrigerant_type": "Refrigerant Type",
        "air_handling_air_pattern": "Air Handling Air Pattern", 
        "piping_connection_location": "Piping Connection Location",
        "supply_air_plenums": "Supply Air Plenums", 
        "spare_filters": "Spare Filters",
        "chilled_water_control_valve": "Chilled Water Control Valve", 
        "dual_cool_free_cool": "Dual-Cool / Free-Cool",
        "fan_type": "Fan Type", 
        "life_safety_options": "Life Safety Options",
        "unit_mounted_condensate_pump": "Condensate Pump", 
        "water_leak_detectors": "Water-Leak Detector",
        "floor_stands": "Floor Stand Option", 
        "air_handling_section_vibration_isolators": "Vibration Isolators"
    }

    raw_lines = [line.strip() for line in text.splitlines() if line.strip()]

    for payload_key, field_label in target_fields.items():
        found_values = []
        
        for line in raw_lines:
            line_clean = re.sub(r'^[•\-\*\s\|]+', '', line)
            if line_clean.lower().startswith(field_label.lower()):
                val_candidate = line_clean[len(field_label):].strip()
                val_candidate = re.sub(r'^[:\|\s\-,\.\u201d\u201c’–]+', '', val_candidate).strip()
                if val_candidate and not any(lbl.lower() in val_candidate.lower() for lbl in target_fields.values() if lbl != field_label):
                    found_values.append(val_candidate)

        pattern = re.escape(field_label) + r"\s*[:\-\s–]*\s*([A-Za-z0-9\-\(\)\/\.,\s’–“”\"']{2,120})"
        for m in re.finditer(pattern, text, re.IGNORECASE):
            clean_val = m.group(1).split("   ")[0].strip()
            clean_val = " ".join([w.strip() for w in clean_val.splitlines() if w.strip()])
            if not any(lbl.lower() in clean_val.lower() for lbl in target_fields.values() if lbl != field_label):
                found_values.append(clean_val)

        true_specs = [v for v in found_values if v and v.lower().strip() != "none" and len(v.strip()) > 1]
        
        if true_specs:
            normalized_map[payload_key] = true_specs[0]
        elif found_values:
            normalized_map[payload_key] = found_values[0]
        else:
            normalized_map[payload_key] = "None"
            
    return normalized_map

# =====================================================================
# 4. UNIVERSAL EXTRACTION PIPELINE
# =====================================================================
def run_dynamic_extraction_pipeline(raw_text: str) -> dict:
    print(f"Phase 1b: Running adaptive engineering data extraction matrix...")
    kv = generate_dynamic_kv_map(raw_text)
    
    model_match = re.search(r"\bMCC-[A-Z0-9\-*]+\b", raw_text)
    kv["model_number"] = model_match.group(0) if model_match else None
    
    job_match = re.search(r"(?:JN|Job|Project)[:\s\-]*(\d{5})", raw_text, re.IGNORECASE)
    kv["job_number"] = job_match.group(1) if job_match else (re.search(r"\b\d{5}\b", raw_text).group(0) if re.search(r"\b\d{5}\b", raw_text) else None)

    tag_match = re.search(r"Unit\s*Tag\s*[|\s\-:]*([A-Za-z0-9\~\s\-\,\_]+)", raw_text, re.IGNORECASE)
    kv["unit_tag"] = re.split(r'\s{2,}', tag_match.group(1).strip())[0] if tag_match else "Standard Unit"

    # --- FALLBACK PROTECTION MAPS ---
    if kv["cooling_configuration"] == "None" or kv["cooling_configuration"] == "Chilled Water Air Handling Unit":
        if "chilled water" in raw_text.lower():
            kv["cooling_configuration"] = "Chilled Water Air Handling Unit"
            
    if kv["cooling_capacity"] == "None":
        capacity_regex = re.search(r"(Capacity\s+\d+\s*kW\s*\(\d+\.\d+\s*Tons?\)|Capacity\s+[\d\.]+\s*(?:tons|kW)[\s\w\(\)\.]+)", raw_text, re.IGNORECASE)
        if capacity_regex:
            kv["cooling_capacity"] = capacity_regex.group(1).strip()

    resolved_valve_str = None
    if kv.get("chilled_water_control_valve") and kv["chilled_water_control_valve"] != "None":
        resolved_valve_str = kv["chilled_water_control_valve"]
    elif kv.get("cooling_capacity_control") and kv["cooling_capacity_control"] != "None":
        resolved_valve_str = kv["cooling_capacity_control"]

    search_mass = (resolved_valve_str or "") + " " + raw_text.lower()
    
    if any(x in search_mass for x in ["3-way valve", "3 way valve", "3-way chilled", "3 way chilled", "3-way", "3 way"]):
        kv["cooling_capacity_control"] = "Electronic 3-Way Chilled Water Control Valve"
    elif any(x in search_mass for x in ["2-way valve", "2 way valve", "2-way chilled", "2 way chilled", "2-way", "2 way"]):
        kv["cooling_capacity_control"] = "Electronic 2-Way Chilled Water Control Valve"
    elif resolved_valve_str:
        kv["cooling_capacity_control"] = resolved_valve_str
    else:
        valve_regex = re.search(r"((?:Electronic\s+\d+-Way|Modulating\s+\d+-Way)\s+Chilled\s+Water[^.\n]+|Chilled\s+Water\s+Control\s+Valve\s*[:\-\s]*([A-Za-z0-9\-\s]+))", raw_text, re.IGNORECASE)
        kv["cooling_capacity_control"] = valve_regex.group(1).strip() if valve_regex else "Chilled Water Control Valve Chilled Water Valve"

    if kv["fan_type"] == "None" and ("backward-inclined" in raw_text.lower() or "backward inclined" in raw_text.lower()):
        kv["fan_type"] = "Qty (1) EC DD Backward-Inclined Impeller"

    if kv["filter_options"] == "None" or "merv" not in kv["filter_options"].lower():
        if "merv 8" in raw_text.lower() or "merv-8" in raw_text.lower():
            kv["filter_options"] = "4” Merv-8 Filter"
        elif "merv 13" in raw_text.lower() or "merv-13" in raw_text.lower():
            kv["filter_options"] = "4” Merv-13 Filter"

    if kv["air_handling_air_pattern"] == "None":
        if "up-flow" in raw_text.lower() or "upflow" in raw_text.lower():
            kv["air_handling_air_pattern"] = "Up-Flow: Free Front Return" if "front" in raw_text.lower() else "Up-Flow: Rear Return"
        elif "down-flow" in raw_text.lower() or "downflow" in raw_text.lower():
            kv["air_handling_air_pattern"] = "Down-Flow Evap Air Pattern"

    return kv

# =====================================================================
# 5. CLI EXTRACTION MODE (for Java subprocess integration)
# =====================================================================
def cli_extract(pdf_path: str) -> dict:
    """Extract fields from PDF, return dict matching Java BomCompilationDto.Request."""
    raw_content = extract_pdf_text_natively(pdf_path)
    extracted_matrix = run_dynamic_extraction_pipeline(raw_content)
    validated = DynamicSalesQuoteSchema.model_validate(extracted_matrix)
    clean = validated.model_dump()
    clean["electrical_data"] = {}
    return clean

# =====================================================================
# 6. CORE EXECUTION PIPELINE ENTRY POINT
# =====================================================================
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract HVAC specs from PDF")
    parser.add_argument("--pdf", help="Path to PDF file")
    parser.add_argument("--json-output", action="store_true",
                        help="Output JSON to stdout instead of running full pipeline")
    args = parser.parse_args()

    if args.pdf and args.json_output:
        result = cli_extract(args.pdf)
        print(json.dumps(result, indent=2))
        sys.exit(0)

    CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
    
    inputs_folder = os.path.join(CURRENT_DIR, "inputs")
    pdf_files = [f for f in os.listdir(inputs_folder) if f.lower().endswith('.pdf')]
    
    if not pdf_files:
        print(f"❌ Target context error: No PDF files located inside '{inputs_folder}' folder.")
        exit(1)
        
    INPUT_FILE = os.path.join(inputs_folder, pdf_files[0])
    OUTPUT_JSON_FILE = os.path.join(CURRENT_DIR, "output_bom.json")
    
    print(f"📂 Dynamically picked submittal file: {pdf_files[0]}")
    pipeline_start = time.time()
    db_conn = None
    
    try:
        print("🔌 Connecting to live PostgreSQL catalog instance via environment settings...")
        db_conn = psycopg2.connect(
            host=os.getenv("DB_HOST", "localhost"),          
            database=os.getenv("DB_NAME"),   
            user=os.getenv("DB_USER"),           
            password=os.getenv("DB_PASSWORD"),   
            port=os.getenv("DB_PORT", "5432")
        )
        
        raw_content = extract_pdf_text_natively(INPUT_FILE)
        extracted_matrix = run_dynamic_extraction_pipeline(raw_content)
        
        validated_output = DynamicSalesQuoteSchema.model_validate(extracted_matrix)
        clean_dict = validated_output.model_dump()
        
        live_engine = DatabaseBOMRuleEngine(db_connection=db_conn, extracted_data=clean_dict)
        live_bom_dataset = live_engine.resolve_level_1_from_db()
        
        print(f"\n💾 [STEP 4: SAVING RESULTS AS JSON FILE]")
        with open(OUTPUT_JSON_FILE, "w", encoding="utf-8") as json_file:
            json.dump(live_bom_dataset, json_file, indent=2, ensure_ascii=False)
        print(f"  └── File saved successfully at: {OUTPUT_JSON_FILE}")
        
        bom_records = live_bom_dataset.get("resolved_database_bom", [])
        
        if bom_records and isinstance(bom_records, list):
            print(f"\n📊 [STEP 5: TABULATED DATABASE BOM CONFIGURATION MATRIX]")
            table_rows = []
            for idx, row in enumerate(bom_records, 1):
                table_rows.append([
                    idx,
                    row.get("component_name"),
                    row.get("category"),
                    row.get("quantity"),
                    row.get("routing"),
                    row.get("misys_part_number"),
                    row.get("misys_description") # Added description data field reference to rows
                ])
            
            # Appended Misys Description right as the terminal layout column
            headers = ["#", "Component Name", "Category Group", "Qty", "Routing Step", "Misys Part Number", "Misys Description"]
            print(tabulate(table_rows, headers=headers, tablefmt="grid"))
        else:
            print("\n📊 [STEP 5: TABULATED DATABASE BOM CONFIGURATION MATRIX]")
            print("⚠ No matching configuration matrix table records found or query returned empty context.")
        
        print(f"\n🏁 Complete Pipeline Ingestion Runtime: {time.time() - pipeline_start:.2f} seconds")
        
    except Exception as e:
        print(f"❌ Pipeline Execution Aborted: {str(e)}")
    finally:
        if db_conn:
            db_conn.close()
            print("🔌 Database operation handle session successfully released.")