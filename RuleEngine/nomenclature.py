import re
from typing import Dict, Any, List

class NomenclatureParser:
    """
    Nomenclature Vector Parser (Fully Dynamic)
    Ingests raw string variables, cleans formatting anomalies,
    joins the nomenclature_positions definitions, and returns a processed metadata dictionary.
    """
    
    def __init__(self, conn):
        self.conn = conn
        self.positions = self._fetch_position_mappings()

    def _fetch_position_mappings(self) -> List[Dict[str, Any]]:
        """Fetch positional maps from nomenclature_positions table."""
        with self.conn.cursor() as cur:
            cur.execute("SELECT digit_start, char_length, field_key FROM nomenclature_positions;")
            colnames = [desc[0] for desc in cur.description]
            rows = cur.fetchall()
            return [dict(zip(colnames, r)) for r in rows]

    def parse(self, model_string: str) -> Dict[str, str]:
        """
        Cleans and tokenizes the model string using database positions.
        """
        if not model_string:
            return {}

        # Transforms any raw model string into an attribute map dynamically.
        # Removes delimiters and extracts tokens using nomenclature_positions metadata.
        # Use regex to strip all characters that are not letters, digits, or asterisk
        clean_sequence = re.sub(r'[^A-Z0-9*]', '', model_string.upper()).strip()
        
        extracted_contract = {}
        for rule in self.positions:
            digit_start = rule["digit_start"]
            char_length = rule["char_length"]
            field_key = rule["field_key"]
            
            start_idx = digit_start - 1
            
            if start_idx < len(clean_sequence):
                if char_length == 99:
                    extracted_contract[field_key] = clean_sequence[start_idx:]
                else:
                    end_idx = start_idx + char_length
                    extracted_contract[field_key] = clean_sequence[start_idx:end_idx]
                    
        # Normalize cooling_valve to remove trailing digits if it starts with R (e.g. R4 -> R)
        valve = extracted_contract.get("cooling_valve", "")
        if valve.startswith("R") and len(valve) > 1:
            extracted_contract["cooling_valve"] = "R"

        # Backward compatibility fallbacks for logic that checks old names or prefixes
        if "cabinet_cooling_prefix" not in extracted_contract and len(clean_sequence) >= 3:
            extracted_contract["cabinet_cooling_prefix"] = clean_sequence[0:3]
        if "cooling" not in extracted_contract and len(clean_sequence) >= 3:
            extracted_contract["cooling"] = clean_sequence[2:3]
            
        return extracted_contract
