import os
import json
import time
import re
import subprocess
import ollama
from pydantic import BaseModel, Field
from typing import Optional

# =====================================================================
# 1. EXPANDED SPECIFICATION SCHEMA CONTRACT
# =====================================================================
class HVACExtractionSchema(BaseModel):
    # Core Elements
    job_number: Optional[str] = Field(None, description="5-digit numeric job reference number")
    unit_tag: Optional[str] = Field(None, description="The engineering tag designation, e.g., CRAC-1")
    model_number: Optional[str] = Field(None, description="The complete alphanumeric model code sequence starting with MCC-")
    voltage_v: Optional[int] = Field(None, description="Voltage parsed strictly as integer value, e.g., 208")
    phase: Optional[int] = Field(None, description="Power phase configuration count integer, e.g., 3")
    mca_amps: Optional[float] = Field(None, description="MCA float value, e.g., 8.8")
    mop_amps: Optional[float] = Field(None, description="MOP float value, e.g., 15.0")
    disconnect_type: Optional[str] = Field(None, description="Standard string value mapping: Fused, Non-Fused, or null")
    sccr_rating_ka: Optional[int] = Field(None, description="Short Circuit Current Rating integer component, e.g., 65")
    has_phase_monitor: bool = Field(False, description="True ONLY if marked Included")
    has_condensate_pump: bool = Field(False, description="True ONLY if marked Included")
    water_detector_type: Optional[str] = Field(None, description="Leak detector configuration: Cable, Spot, or null")

    # Image Requested Fields Matrix
    cooling_configuration: Optional[str] = Field(None, description="Cooling Configuration field value")
    cooling_capacity: Optional[str] = Field(None, description="Cooling Capacity field value")
    cooling_capacity_control: Optional[str] = Field(None, description="Cooling Capacity Control field value")
    main_power: Optional[str] = Field(None, description="Main Power electrical layout text string")
    unit_mounted_heat_type: Optional[str] = Field(None, description="Unit Mounted Heat Type text string")
    humidification: Optional[str] = Field(None, description="Humidification specification text string")
    head_pressure_control: Optional[str] = Field(None, description="Head Pressure Control parameter string")
    control: Optional[str] = Field(None, description="Control processor platform configuration string")
    bms: Optional[str] = Field(None, description="BMS protocol string specification")
    addional_outputs: Optional[str] = Field(None, description="Additional Outputs status layout string")
    additional_inputs: Optional[str] = Field(None, description="Additional Inputs status layout string")
    remote_sensors: Optional[str] = Field(None, description="Remote Sensors configurations string")
    ahu_main_power_options: Optional[str] = Field(None, description="AHU Main Power Options text layout string")
    unit_mounted_condensate_pump: Optional[str] = Field(None, description="Unit Mounted Condensate Pump configuration detail")
    filter_options: Optional[str] = Field(None, description="Filter Options physical setup layout string")
    refrigerant_type: Optional[str] = Field(None, description="Refrigerant Type code designation text")
    air_handling_air_pattern: Optional[str] = Field(None, description="Air Handling Air Pattern description flow direction")
    piping_connection_location: Optional[str] = Field(None, description="Piping Connection Location alignment description")
    supply_air_plenums: Optional[str] = Field(None, description="Supply Air Plenums accessory option status")
    floor_stands: Optional[str] = Field(None, description="Floor Stands mounting specs description")
    air_handling_section_vibration_isolators: Optional[str] = Field(None, description="Air Handling Section Vibration Isolators setup")
    compressor_sound_jackets: Optional[str] = Field(None, description="Compressor Sound Jackets configuration detail")
    water_leak_detectors: Optional[str] = Field(None, description="Water-Leak Detectors field value tracking profile")
    spare_filters: Optional[str] = Field(None, description="Spare Filters order configuration inclusion option")


# =====================================================================
# 2. DETERMINISTIC HTML CELL INGESTION PARSER
# =====================================================================
def parse_markdown_spec_dictionary(raw_text: str) -> dict:
    kv_map = {}
    text_clean = re.sub(r'</tr>', '\n', raw_text)
    text_clean = re.sub(r'</td><td>', ': ', text_clean)
    text_clean = re.sub(r'<.*?>', '', text_clean)
    
    for line in text_clean.splitlines():
        if ":" in line:
            parts = line.split(":", 1)
            key = re.sub(r'\s+', ' ', parts[0]).strip().lower()
            val = parts[1].strip()
            if key and val:
                kv_map[key] = val
    return kv_map


# =====================================================================
# 3. AUTOMATED CLI PARSER (PHASE 1a: NATIVE EXTRACTION)
# =====================================================================
def extract_pdf_to_markdown_via_cli(pdf_path: str, output_dir: str, target_md_path: str) -> str:
    print(f"\n🔄 Phase 1a: Launching local MinerU parser on CPU...")
    start_time = time.time()
    
    command = ["mineru", "-p", pdf_path, "-o", output_dir, "-b", "pipeline"]
    result = subprocess.run(command, capture_output=True, text=True)
    
    if result.returncode != 0:
        raise RuntimeError(f"MinerU execution error: {result.stderr}")
        
    if not os.path.exists(target_md_path):
        raise FileNotFoundError(f"Could not locate parsed output Markdown at: {target_md_path}")
        
    print(f"⏱️  Phase 1a (MinerU Layout Extraction) took: {time.time() - start_time:.2f} seconds")
    
    with open(target_md_path, "r", encoding="utf-8") as f:
        markdown_content = f.read()
    return markdown_content


# =====================================================================
# 4. HYBRID REGEX & LOCAL LLM ENGINE (PHASE 1b: DATA CONSTRAINER)
# =====================================================================
def run_hybrid_extraction_pipeline(raw_text: str) -> dict:
    print(f"\n🦙 Phase 1b: Running high-performance hybrid data extraction matrix...")
    kv = parse_markdown_spec_dictionary(raw_text)

    # 1. 100% Dynamic Direct Mapping Matrix
    payload = {
        "job_number": None,
        "unit_tag": kv.get("unit tag"),
        "model_number": None,
        "cooling_method": "Chilled Water" if "chilled water" in (kv.get("cooling configuration", "")).lower() else "DX Split",
        "voltage_v": None,
        "phase": None,
        "mca_amps": None,
        "mop_amps": None,
        "disconnect_type": None,
        "sccr_rating_ka": None,
        "has_phase_monitor": False,
        "has_condensate_pump": False,
        "water_detector_type": None,
        
        # Ingest values dynamically straight out of the parsed dictionary keys
        "cooling_configuration": kv.get("cooling configuration"),
        "cooling_capacity": kv.get("cooling capacity"),
        "cooling_capacity_control": kv.get("cooling capacity control"),
        "main_power": kv.get("main power"),
        "unit_mounted_heat_type": kv.get("unit mounted heat type"),
        "humidification": kv.get("humidification"),
        "head_pressure_control": kv.get("head pressure control"),
        "control": kv.get("control"),
        "bms": kv.get("bms"),
        "addional_outputs": kv.get("addional outputs") or kv.get("additional outputs"),
        "additional_inputs": kv.get("additional inputs"),
        "remote_sensors": kv.get("remote sensors"),
        "ahu_main_power_options": kv.get("ahu main power options"),
        "unit_mounted_condensate_pump": kv.get("unit mounted condensate pump"),
        "filter_options": kv.get("filter options"),
        "refrigerant_type": kv.get("refrigerant type"),
        "air_handling_air_pattern": kv.get("air handling air pattern"),
        "piping_connection_location": kv.get("piping connection location"),
        "supply_air_plenums": kv.get("supply air plenums"),
        "floor_stands": kv.get("floor stands"),
        "air_handling_section_vibration_isolators": kv.get("air handling section vibration isolators"),
        "compressor_sound_jackets": kv.get("compressor sound jackets"),
        "water_leak_detectors": kv.get("water-leak detectors"),
        "spare_filters": kv.get("spare filters")
    }

    # 2. Dynamic Structural Regex Sweeps (Extracts parameters regardless of character shifts)
    
    # Extract complete multi-digit Model Numbers starting with MCC- dynamically
    mcc_match = re.search(r"MCC-[A-Z0-9\-]+", raw_text)
    if mcc_match:
        payload["model_number"] = mcc_match.group(0)

    # Scrape 5-digit job reference arrays dynamically
    job_match = re.search(r"\b\d{5}\b", raw_text)
    if job_match:
        payload["job_number"] = job_match.group(0)

    # Extract clean Electrical Nameplate arrays dynamically (FLA | MCA | MOP)
    nameplate_match = re.search(r"([\d\.]+)\s*MCA\s*\|\s*([\d\.]+)\s*MOP", raw_text, re.IGNORECASE)
    if nameplate_match:
        payload["mca_amps"] = float(nameplate_match.group(1))
        payload["mop_amps"] = float(nameplate_match.group(2))

    # Parse Volt/Phase patterns dynamically (e.g., 208/3/60 or 460/3/60)
    power_match = re.search(r"(\d{3})/(\d)", raw_text)
    if power_match:
        payload["voltage_v"] = int(power_match.group(1))
        payload["phase"] = int(power_match.group(2))

    # Determine dynamic Disconnect configurations
    disconnect_str = str(kv.get("disconnect", "") or kv.get("ahu power options", "")).lower()
    if "fused" in disconnect_str:
        payload["disconnect_type"] = "Fused"
    elif "non-fused" in disconnect_str:
        payload["disconnect_type"] = "Non-Fused"

    sccr_match = re.search(r"(\d+)\s*kA\s*SCCR", raw_text, re.IGNORECASE)
    if sccr_match:
        payload["sccr_rating_ka"] = int(sccr_match.group(1))

    # 3. Leverage local LLM strictly for natural language accessory inclusions verification
    start_time = time.time()
    prompt = (
        f"Confirm true/false statuses from this config text:\n"
        f"- Set has_phase_monitor to True if Phase Monitor is marked Included.\n"
        f"- Set has_condensate_pump to True if Condensate Pump is marked Included.\n"
        f"- Set water_detector_type to 'Cable' if Cable Type is present.\n\n"
        f"Data Log:\n{raw_text[:2000]}"
    )
    
    try:
        response = ollama.chat(
            model='qwen2.5:3b-instruct-q4_K_M', 
            messages=[
                {'role': 'system', 'content': 'Return JSON matching schema exclusively.'},
                {'role': 'user', 'content': prompt}
            ],
            format=HVACExtractionSchema.model_json_schema(),
            options={'temperature': 0.0, 'num_ctx': 1024, 'num_thread': 4}
        )
        llm_json = json.loads(response['message']['content'])
        payload["has_phase_monitor"] = llm_json.get("has_phase_monitor", False)
        payload["has_condensate_pump"] = llm_json.get("has_condensate_pump", False)
        if llm_json.get("water_detector_type"):
            payload["water_detector_type"] = "Cable"
    except Exception as e:
        print(f"⚠️ Dynamic LLM mapping step warning: {str(e)}")

    print(f"⏱️  Phase 1b (Dynamic Processing Matrix) took: {time.time() - start_time:.2f} seconds")
    return payload


# =====================================================================
# 5. ENVIRONMENT PIPELINE RUNNER
# =====================================================================
if __name__ == "__main__":
    CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
    
    # -----------------------------------------------------------------
    # DYNAMIC FILE TARGETING: Change this filename string to process ANY document!
    # -----------------------------------------------------------------
    TARGET_FILENAME = "MC1" 
    
    INPUT_FILE = os.path.join(CURRENT_DIR, "inputs", f"{TARGET_FILENAME}.pdf")
    OUTPUT_TARGET = os.path.join(CURRENT_DIR, "parsed_outputs")
    TARGET_MD_PATH = os.path.join(OUTPUT_TARGET, TARGET_FILENAME, "auto", f"{TARGET_FILENAME}.md")
    
    os.makedirs(os.path.join(CURRENT_DIR, "inputs"), exist_ok=True)
    os.makedirs(OUTPUT_TARGET, exist_ok=True)
    
    if not os.path.exists(INPUT_FILE):
        print(f"⚠️  Please verify you have dropped your target document into: {INPUT_FILE}")
    else:
        pipeline_start = time.time()
        try:
            raw_markdown = extract_pdf_to_markdown_via_cli(INPUT_FILE, OUTPUT_TARGET, TARGET_MD_PATH)
            raw_extracted_payload = run_hybrid_extraction_pipeline(raw_markdown)
            validated_payload = HVACExtractionSchema.model_validate(raw_extracted_payload)
            total_pipeline_time = time.time() - pipeline_start
            
            print("\n" + "="*50)
            print("📈 SYSTEM INGESTION TIMING REPORT:")
            print(f"🏁 Total Pipeline Execution Duration: {total_pipeline_time:.2f} seconds")
            print("="*50)
            
            print(f"\n🏆 Successfully Normalized Ingested Data Matrix for {TARGET_FILENAME}.pdf:")
            print(json.dumps(validated_payload.model_dump(), indent=2))
            
        except Exception as e:
            print(f"❌ In-house processing pipeline error: {str(e)}")