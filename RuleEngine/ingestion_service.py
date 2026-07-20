import json
from typing import Dict, Any
from nomenclature import NomenclatureParser

class IngestionService:
    """
    Stage 1 Stateful Ingestion Service
    Isolates parsing and commits parsed characteristics to the DB state store.
    """

    def __init__(self, conn):
        self.conn = conn
        self.parser = NomenclatureParser(conn)
        self._ensure_schema()

    def _ensure_schema(self):
        """Ensures that the stateful job_specifications table exists."""
        ddl = """
        CREATE TABLE IF NOT EXISTS public.job_specifications (
            job_number VARCHAR(100) PRIMARY KEY,
            model_string VARCHAR(255) NOT NULL,
            size VARCHAR(100) NOT NULL,
            power_supply VARCHAR(100) NOT NULL,
            model VARCHAR(100) NOT NULL,
            specifications JSONB NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        """
        with self.conn.cursor() as cur:
            cur.execute(ddl)
        self.conn.commit()

    def ingest(self, payload: Dict[str, Any]) -> str:
        """
        Parses the model string and persists the specifications state to the DB.
        Returns the registered job_number.
        """
        job_number = payload.get("job_number") or payload.get("base_order_number") or "MO-TEMP"
        # strip 'JN ' prefix from job number if present
        if str(job_number).startswith("JN "):
            job_number = str(job_number)[3:]
            
        model_string = payload.get("model_string") or payload.get("unit_name") or ""
        size = payload.get("size", "")
        power_supply = payload.get("power_supply", "")
        model = payload.get("model", "")

        # Parse nomenclature dynamically
        specs = self.parser.parse(model_string)
        
        # Merge input attributes and additional metadata
        specs.update(payload.get("additional_metadata", {}))
        
        # Include base payload attributes in specs just in case
        specs["size"] = size
        specs["power_supply"] = power_supply
        specs["model"] = model

        # Stateful whitelisting extraction
        specs["unit_name"] = model_string
        specs["job_number"] = job_number
        
        # Format unit description exactly as requested if parameters are present
        cab_style = payload.get("cabinet_style")
        air_pat = payload.get("air_pattern")
        opts = payload.get("options")
        dwg = payload.get("dwg_no")
        
        if cab_style and air_pat and opts and dwg:
            specs["unit_description"] = f"{cab_style} {air_pat} ({opts}) per {dwg}"
        else:
            specs["unit_description"] = payload.get("unit_description") or ""

        # Parse electrical specs block string (e.g. 208V / 3-Phase / 60Hz | 6.5 FLA | 15 MOP | 5kA SCCR)
        elec_specs = payload.get("electrical_specs") or ""
        specs["electrical_specs"] = elec_specs
        
        if elec_specs:
            parts = [p.strip() for p in elec_specs.split("|")]
            for part in parts:
                if "FLA" in part:
                    specs["fla"] = part.split()[0]
                elif "MOP" in part:
                    specs["mop"] = part.split()[0]
                elif "SCCR" in part:
                    specs["sccr"] = part.split()[0]

        # Support direct properties in payload
        if "fla" in payload:
            specs["fla"] = payload["fla"]
        if "mop" in payload:
            specs["mop"] = payload["mop"]
        if "sccr" in payload:
            specs["sccr"] = payload["sccr"]

        # Stateful Ingest via UPSERT
        query = """
        INSERT INTO public.job_specifications (job_number, model_string, size, power_supply, model, specifications, updated_at)
        VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
        ON CONFLICT (job_number) 
        DO UPDATE SET 
            model_string = EXCLUDED.model_string,
            size = EXCLUDED.size,
            power_supply = EXCLUDED.power_supply,
            model = EXCLUDED.model,
            specifications = EXCLUDED.specifications,
            updated_at = CURRENT_TIMESTAMP;
        """
        with self.conn.cursor() as cur:
            cur.execute(query, (job_number, model_string, size, power_supply, model, json.dumps(specs)))
        self.conn.commit()
        return job_number
