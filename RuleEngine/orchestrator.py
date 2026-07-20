import os
import sys
import re
from typing import Dict, Any, List
import psycopg2

# Adjust path to import from BOMExt
current_dir = os.path.dirname(os.path.abspath(__file__))
bomext_dir = os.path.join(current_dir, "BOMExt")
if bomext_dir not in sys.path:
    sys.path.append(bomext_dir)

from pipeline import run_pipeline
from bom_engine import BOMCompiler, UnmappedModelError
from nomenclature import NomenclatureParser

class BOMOrchestrator:
    """
    BOM Orchestrator
    Bridges the PDF extraction engine (BOMExt) with the core compiler engine.
    """

    def __init__(self, conn):
        self.conn = conn
        self.compiler = BOMCompiler(conn)
        self.parser = NomenclatureParser(conn)

    def process_pdf(self, pdf_path: str, base_order_number: str = "MO-TEMP") -> List[Dict[str, Any]]:
        """
        Runs the extraction pipeline on the PDF, extracts model parameters,
        resolves them against database records, and compiles the BOMs.
        """
        if not os.path.exists(pdf_path):
            raise FileNotFoundError(f"PDF file not found at: {pdf_path}")

        print(f"Extracting PDF data via BOMExt pipeline: {pdf_path}")
        extraction_result = run_pipeline(pdf_path)
        final_record = extraction_result.get("final_record")
        if not final_record:
            raise ValueError("PDF extraction failed: final_record is missing in output.")

        # 1. Extract model string
        metadata = final_record.get("metadata", {})
        model_string = metadata.get("model_number")
        if not model_string:
            # Fallback to look at specifications keys
            specs = final_record.get("specifications", {})
            for key in specs.keys():
                # Model strings usually start with MC or FC and have dashes
                match = re.search(r"\b[A-Z]{3,4}-[0-9A-Z*-]{8,}\b", key, re.IGNORECASE)
                if match:
                    model_string = match.group(0)
                    break
        
        if not model_string:
            raise ValueError("Could not extract a valid model string from the PDF.")

        print(f"Extracted model string: {model_string}")

        parsed_features = self.parser.parse(model_string)
        cabinet = parsed_features.get("cabinet_style", "MC")
        capacity = parsed_features.get("nominal_capacity_kw", "")
        power_digit = parsed_features.get("digit_8_power", "")

        if not capacity or not power_digit:
            raise ValueError(
                f"Failed to parse nomenclature details. Model: {model_string}, "
                f"features: capacity='{capacity}', power_supply_digit='{power_digit}'"
            )

        # 2. Extract unit power supply
        power_supply = self._extract_unit_power(final_record)
        if not power_supply:
            # Fallback mapping based on power digit
            power_map = {
                "1": "208/1/60",
                "3": "208/3/60",
                "4": "460/3/60",
                "5": "575/3/60",
                "7": "277/1/60"
            }
            power_supply = power_map.get(power_digit, "460/3/60")
        
        print(f"Resolved power supply: {power_supply}")

        # Normalize power digit based on resolved power supply to prevent parse shift issues
        power_supply_map = {
            "208/1/60": "1",
            "208/3/60": "3",
            "460/3/60": "4",
            "575/3/60": "5",
            "277/1/60": "7"
        }
        power_digit = power_supply_map.get(power_supply, power_digit)

        # 3. Extract quantity
        quantity = self._extract_quantity(final_record)
        print(f"Resolved quantity: {quantity}")

        # 4. Resolve size name in database by capacity kW
        size_name = self._resolve_database_size(capacity)
        if not size_name:
            raise UnmappedModelError(f"Could not map capacity kW '{capacity}' to any active size name in database.")
        print(f"Mapped size name: {size_name}")

        # 5. Build database model name matching wildcards
        model_name = f"{cabinet}_-{capacity}__-{power_digit}"
        print(f"Constructed model name: {model_name}")

        # Compile payload
        payload = {
            "quantity": quantity,
            "total_quantity": quantity,
            "model_string": model_string,
            "size": size_name,
            "power_supply": power_supply,
            "model": model_name,
            "job_number": base_order_number,
            "base_order_number": base_order_number,
            "additional_metadata": {
                "digit_8_power": power_digit,
                "nominal_capacity_kw": capacity,
                "cabinet_style": cabinet
            }
        }

        # Run compilation
        return self.compiler.compile(payload)

    def _extract_unit_power(self, final_record: Dict[str, Any]) -> str:
        """Extracts Main/Unit Power supply name from the record sections."""
        # Try Electrical Data -> Unit Power
        p = final_record.get("Electrical Data", {}).get("fields", {}).get("Unit Power")
        if p:
            return str(p).strip()
            
        # Try specifications -> Main Power
        specs = final_record.get("specifications", {})
        for spec_val in specs.values():
            if isinstance(spec_val, dict):
                p = spec_val.get("fields", {}).get("Main Power")
                if p:
                    return str(p).strip()

        # Fallback scan all sections
        for sec_val in final_record.values():
            if isinstance(sec_val, dict):
                fields = sec_val.get("fields", {})
                for k, v in fields.items():
                    if k.lower() in ("unit power", "main power"):
                        return str(v).strip()
        return ""

    def _extract_quantity(self, final_record: Dict[str, Any]) -> int:
        """Extracts order quantity from quantity fields or unit tag counts."""
        for sec_val in final_record.values():
            if isinstance(sec_val, dict):
                fields = sec_val.get("fields", {})
                for k, v in fields.items():
                    if "qty" in k.lower() or "quantity" in k.lower():
                        # check for number in parentheses, e.g. "Qty (3)"
                        match = re.search(r"\((\d+)\)", k)
                        if match:
                            return int(match.group(1))
                        # check if value is a number
                        match_val = re.search(r"\b(\d+)\b", str(v))
                        if match_val:
                            return int(match_val.group(1))

        # Check metadata -> unit_tag for comma separated values count
        unit_tag = final_record.get("metadata", {}).get("unit_tag")
        if unit_tag:
            tags = [t.strip() for t in unit_tag.split(",") if t.strip()]
            if tags:
                return len(tags)

        return 1

    def _resolve_database_size(self, capacity: str) -> str:
        """Finds matching size name in sizes table using capacity kW."""
        try:
            kw_val = int(capacity)
        except ValueError:
            return ""

        with self.conn.cursor() as cur:
            cur.execute("SELECT name FROM sizes WHERE is_active = True AND is_deleted = False;")
            sizes = [row[0] for row in cur.fetchall()]

        # Match size containing the kW value, e.g. "7 kW" or "7.0 kW"
        for size in sizes:
            if f"{kw_val} kW" in size or f"{kw_val}.0 kW" in size:
                return size
        return ""
