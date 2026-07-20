import re
from typing import Dict, Any, List
from nomenclature import NomenclatureParser
from evaluator import evaluate_predicate

class UnmappedModelError(Exception):
    """Raised when a model, size, power supply, or unit family cannot be mapped in the database."""
    pass

class BOMCompiler:
    """
    Manufacturing Order Core Compiler Engine (Strict Mode)
    Lazy-fetches pre-saved submittal specifications and applies strict whitelisting.
    """

    def __init__(self, conn):
        self.conn = conn

    def compile(self, payload: Any, total_quantity: float = None) -> List[Dict[str, Any]]:
        """
        Executes the compiled pipeline.
        Supports both direct job_number strings and backward-compatible payload dicts.
        """
        if isinstance(payload, dict):
            # Stage 1 Ingestion Fallback (Backward compatibility)
            from ingestion_service import IngestionService
            ingester = IngestionService(self.conn)
            job_number = ingester.ingest(payload)
            total_quantity = payload.get("total_quantity") or payload.get("quantity") or 1.0
            total_quantity = float(total_quantity)
        else:
            job_number = str(payload)
            # strip 'JN ' prefix if present
            if job_number.startswith("JN "):
                job_number = job_number[3:]
            total_quantity = float(total_quantity) if total_quantity is not None else 1.0

        if total_quantity <= 0:
            raise ValueError(f"total_quantity must be positive, got {total_quantity}")

        # Stage 2: Lazy Fetch stateful specifications from database
        with self.conn.cursor() as cur:
            cur.execute("""
                SELECT model_string, size, power_supply, model, specifications
                FROM public.job_specifications
                WHERE job_number = %s;
            """, (job_number,))
            row = cur.fetchone()
            if not row:
                raise UnmappedModelError(f"No stateful specifications found in database for Job Number '{job_number}'.")
            model_string, contract_size, contract_power, contract_model, specifications = row

        # Resolve footprint coordinates using specifications
        unit_family_id, baseline_assembly = self._resolve_grid_coordinates(
            contract_size, contract_power, contract_model, specifications
        )

        # Strict Whitelisting of Active Attributes required by logic predicates
        active_fields = self._get_active_rule_fields(unit_family_id)
        whitelisted_features = {k: v for k, v in specifications.items() if k in active_fields}

        # Retrieve component config rows
        raw_components = self._fetch_components_for_family(unit_family_id)

        # Batch Allocation Splitting (The Split Engine)
        batches = self._split_batches(job_number, total_quantity)

        is_chilled_water = whitelisted_features.get("cooling_config") == "C" or whitelisted_features.get("cooling") == "C"

        # Phase C.2: Step 7 Dynamic Exclusions for Chilled Water Units (Zero Hardcoding)
        exclude_categories = set()
        if is_chilled_water:
            with self.conn.cursor() as cur:
                exclude_query = """
                    SELECT DISTINCT cat.name 
                    FROM public.bom_configs bc
                    JOIN public.components c ON bc.component_id = c.id
                    JOIN public.categories cat ON c.category_id = cat.id
                    WHERE bc.rule_predicate_json->>'field' = 'cooling_config' 
                      AND bc.rule_predicate_json->>'operator' = 'NOT_CONTAINS'
                      AND bc.rule_predicate_json->>'value' = 'C';
                """
                cur.execute(exclude_query)
                exclude_categories = {row[0].lower() for row in cur.fetchall()}

        # Phase D: Dynamic Scale & Redundancy Aggregation Map Loop
        compiled_mos = []
        for batch in batches:
            mo_number = batch["mo_number"]
            current_batch_qty = batch["quantity"]
            
            # Local compilation dictionary grouped by unique composite key: (part_number, routing_category)
            base_unit_blueprint: Dict[tuple, Dict[str, Any]] = {}
            
            has_28_io = False
            has_ec_fan = False
            
            for comp in raw_components:
                is_base = comp.get("is_base_feature")
                pred = comp.get("rule_predicate_json")
                comp_name = comp.get("component_name") or ""
                part_no = comp.get("part_number")
                routing_name = comp.get("routing_name") or "General"
                cat_name = (comp.get("category_name") or "").lower()
                routing_type = comp.get("routing_type") or "mechanical"
                
                # Step 7 Safeguard: Block refrigeration parts dynamically from chilled water units
                if is_chilled_water:
                    if cat_name in exclude_categories:
                        continue
                    # Forcefully catch and drop leak detection variation tokens (r454b, rld, gas sensor)
                    comp_lbl = comp_name.lower()
                    if any(t in comp_lbl for t in ["r454b", "rld", "gas sensor"]):
                        continue

                # Amperage Layout Controls: Override disconnect for 12 kW frame capacity matrix
                capacity = whitelisted_features.get('nominal_capacity_kw')
                is_12_kw = (capacity == "012" or capacity == "12")
                
                # Spreadsheet-Driven Electrical Sizing: Main Disconnect
                sccr = whitelisted_features.get("sccr")
                mop = whitelisted_features.get("mop")
                if sccr == "5kA" or sccr == "5":
                    mop_val = None
                    if mop:
                        mop_str = str(mop).upper().replace("A", "").strip()
                        if mop_str.isdigit():
                            mop_val = int(mop_str)
                    if mop_val is not None and mop_val <= 20:
                        if part_no == "DISC-TD-NF-600/3-025A" or "Disconnect" in comp_name:
                            part_no = "DISC-TD-NF-600/3-020A_4H"
                            comp_name = "Disconnect (20A non-fused thru-door)"
                            comp["part_number"] = part_no
                            comp["part_description"] = "20A UL_600V 3P_NF_Thru-Door Indoor_(VCCF0_SQD)_4 Hole"

                # If standard 12A/25A disconnect remains for 12 kW
                if is_12_kw and part_no == "DISC-TD-NF-600/3-025A":
                    part_no = "DISC-TD-NF-600/3-020A_4H"
                    comp_name = "Disconnect (20A non-fused thru-door)"
                    comp["part_number"] = part_no
                    comp["part_description"] = "20A UL_600V 3P_NF_Thru-Door Indoor_(VCCF0_SQD)_4 Hole"

                # Spreadsheet-Driven Electrical Sizing: Fan Contactor
                fla = whitelisted_features.get("fla")
                if fla:
                    fla_str = str(fla).upper().replace("A", "").strip()
                    try:
                        fla_val = float(fla_str)
                        if fla_val <= 9.0:
                            if "Contactor" in comp_name or part_no == "CONT-NR-3P-025A-24V":
                                part_no = "CONT-NR-3P-009A-24V"
                                comp_name = "Supply Fan Contactor (9A)"
                                comp["part_number"] = part_no
                                comp["part_description"] = "Contactor 3P 9A 24V"
                    except ValueError:
                        pass

                # Flag blind microprocessor controller selection
                if part_no == "MC-M172-CNTRL-28":
                    has_28_io = True

                # EC Fan Mapping
                if "Supply Fan" in comp_name and ("Motor" in comp_name or part_no == "BLWBD-EC280-CIB-2" or part_no == "BLWBD-EC315-CIB-3-2"):
                    part_no = "BLWBD-EC315-CIB-3-2"
                    comp_name = "Supply Fan (EC Fan carcass)"
                    comp["part_number"] = part_no
                    comp["part_description"] = "Supply Fan Motor carcass"
                    has_ec_fan = True

                # JSON Logic Predicate Evaluation using STRICT whitelisted features
                included = False
                if is_base is True:
                    included = True
                elif pred and isinstance(pred, dict) and pred:
                    if evaluate_predicate(pred, whitelisted_features):
                        included = True
                
                if not included:
                    continue

                # Accumulate raw foundational base quantities
                base_unit_qty = comp.get("base_quantity") or 1.0
                raw_cell_qty = float(base_unit_qty) if str(base_unit_qty).replace('.', '', 1).isdigit() else 1.0
                
                # composite key combining part_number (or component_name if None) and routing category
                key = (part_no, routing_name) if part_no else (comp_name, routing_name)
                
                if key in base_unit_blueprint:
                    base_unit_blueprint[key]["total_base_qty"] = max(base_unit_blueprint[key]["total_base_qty"], raw_cell_qty)
                    
                    if "controller" in comp_name.lower() and "terminal" not in comp_name.lower():
                        base_unit_blueprint[key]["component_name"] = comp_name
                        base_unit_blueprint[key]["description"] = comp.get("part_description")
                else:
                    base_unit_blueprint[key] = {
                        "category": comp.get("category_name"),
                        "component_name": comp_name,
                        "part_number": part_no,
                        "description": comp.get("part_description"),
                        "uom": comp.get("uom"),
                        "total_base_qty": raw_cell_qty,
                        "routing": routing_name,
                        "routing_type": routing_type
                    }
            
            # Inject matching Inlet Cone if EC Fan is present
            if has_ec_fan:
                key = ("BLWBD-EC315-Q51-31542", "Assembly")
                if key not in base_unit_blueprint:
                    base_unit_blueprint[key] = {
                        "category": "Assembly",
                        "component_name": "Supply Fan Cone",
                        "part_number": "BLWBD-EC315-Q51-31542",
                        "description": "EC Fan Inlet Cone",
                        "uom": "EACH",
                        "total_base_qty": 1.0,
                        "routing": "Assembly",
                        "routing_type": "mechanical"
                    }

            # DIN Rail Infrastructure overrides for blind microprocessor controller (28 I/O)
            if has_28_io or is_chilled_water:
                aux_parts = [
                    ("TERMB-30A600V", "Terminal Block (30A 600V)", "Standard Terminal Block (30A 600V)", 31.0),
                    ("TERMB-ENDPLATE-1", "Terminal Block Endplate 1", "Terminal Block Endplate 1", 1.0),
                    ("TERMB-ENDPLATE-2", "Terminal Block Endplate 2", "Terminal Block Endplate 2", 1.0),
                    ("TERMB-ENDSTOP", "Terminal Block Endstop", "Terminal Block Endstop", 8.0),
                    ("FUSH-WDM-1014", "Fuse Holder Bracket", "Auxiliary Fuse Holder Bracket", 1.0)
                ]
                for part_no, comp_name, desc, qty in aux_parts:
                    key = (part_no, "Panel")
                    if key not in base_unit_blueprint:
                        base_unit_blueprint[key] = {
                            "category": "Panel",
                            "component_name": comp_name,
                            "part_number": part_no,
                            "description": desc,
                            "uom": "EACH",
                            "total_base_qty": qty,
                            "routing": "Panel",
                            "routing_type": "electrical"
                        }

            # Group consolidated items by routing_name
            mo_routings: Dict[str, List[Dict[str, Any]]] = {}
            compiled_line_items = []
            mechanical_components = []
            electrical_components = []
            
            for item in base_unit_blueprint.values():
                base_qty = item["total_base_qty"]
                # Apply order batch size multiplier ONLY ONCE to final sum of base items
                final_scaled_quantity = float(base_qty) * float(current_batch_qty)
                
                comment = self._render_comment(item["component_name"])
                
                item_detail = {
                    "category": item["category"],
                    "component_name": item["component_name"],
                    "component": item["component_name"], # compatibility key
                    "part_number": item["part_number"],
                    "description": item["description"] or "",
                    "uom": item["uom"],
                    "units": item["uom"], # compatibility key
                    "base_quantity": round(float(base_qty), 4),
                    "scaled_quantity": round(float(final_scaled_quantity), 4),
                    "scaled_qty": round(float(final_scaled_quantity), 4), # compatibility key
                    "routing": item["routing"],
                    "routing_type": item.get("routing_type"),
                    "comment": comment
                }
                
                routing_name = item["routing"]
                if routing_name not in mo_routings:
                    mo_routings[routing_name] = []
                mo_routings[routing_name].append(item_detail)
                compiled_line_items.append(item_detail)
                
                # Partition output dynamically based on routing_type
                if item.get("routing_type") == "electrical":
                    electrical_components.append(item_detail)
                else:
                    mechanical_components.append(item_detail)
                
            compiled_mos.append({
                "mo_number": mo_number,
                "mfg_order_number": mo_number, # compatibility key
                "batch_quantity": current_batch_qty,
                "order_quantity": current_batch_qty, # compatibility key
                "assembly": baseline_assembly,
                "routings": mo_routings,
                "line_items": compiled_line_items, # compatibility key
                "mechanical_components": mechanical_components,
                "electrical_components": electrical_components
            })
            
        return compiled_mos

    def _split_batches(self, base_order: str, total_qty: float) -> List[Dict[str, Any]]:
        """Splits quantity into sequential batches of max 4.00 units."""
        cap = 4.00
        batches = []
        
        # Calculate full batches and remainder
        full_batches = int(total_qty // cap)
        remainder = round(total_qty % cap, 4)
        
        batch_idx = 1
        
        for _ in range(full_batches):
            mo_no = f"{base_order}-{batch_idx}A"
            batches.append({
                "mo_number": mo_no,
                "quantity": cap
            })
            batch_idx += 1
            
        if remainder > 0:
            mo_no = f"{base_order}-{batch_idx}A"
            batches.append({
                "mo_number": mo_no,
                "quantity": remainder
            })
            
        return batches

    def _resolve_grid_coordinates(self, size_name: str, power_name: str, model_name: str, features: Dict[str, Any]) -> tuple:
        """Resolves unit_family_id based on names or raises UnmappedModelError."""
        # Resolve size_pat
        capacity = features.get('nominal_capacity_kw')
        if not capacity:
            match = re.search(r'-(\d+)', model_name)
            capacity = match.group(1) if match else size_name
        
        # strip leading zero for size match (e.g. '012' -> '12' to match '3.5-Ton / 12 kW')
        capacity_clean = str(capacity).lstrip('0')
        size_pat = f"%/%{capacity_clean}%"
        
        # Resolve power_pat
        power_digit = features.get('digit_8_power')
        if not power_digit or power_digit not in ('1', '3', '4', '5', '7') or power_digit == '0':
            power_map = {
                "208/1/60": "1",
                "208/3/60": "3",
                "460/3/60": "4",
                "575/3/60": "5",
                "277/1/60": "7"
            }
            power_digit = power_map.get(power_name)
            if not power_digit:
                match = re.search(r'-(\d+)$', model_name)
                power_digit = match.group(1) if match else "4"
        power_pat = f"%{power_digit}%"
        
        # Resolve model_pat
        cabinet = features.get('cabinet_style')
        if not cabinet:
            cabinet = model_name[:2]
        model_pat = f"%{cabinet}%"
        
        with self.conn.cursor() as cur:
            family_query = """
                SELECT uf.id, m.name as baseline_assembly
                FROM public.unit_families uf
                JOIN public.sizes s ON uf.size_id = s.id
                JOIN public.power_supplies p ON uf.power_supply_id = p.id
                JOIN public.models m ON uf.model_id = m.id
                WHERE s.name ILIKE %(size_pat)s AND p.name LIKE %(power_pat)s AND m.name LIKE %(model_pat)s
                  AND uf.is_active = true AND uf.is_deleted = false
            """
            cur.execute(family_query, {
                "size_pat": size_pat,
                "power_pat": power_pat,
                "model_pat": model_pat
            })
            row = cur.fetchone()
            if not row:
                raise UnmappedModelError(
                    f"No matching unit family found for Size '{size_name}', "
                    f"Power Supply '{power_name}', and Model '{model_name}' combo."
                )
            return row[0], row[1]

    def _get_active_rule_fields(self, unit_family_id: str) -> set:
        """
        Scans rule predicates for the given unit family and extracts
        all fields actively used in logic evaluations.
        """
        fields = set()
        
        with self.conn.cursor() as cur:
            cur.execute("""
                SELECT bc.rule_predicate_json
                FROM bom_patterns bp
                JOIN bom_configs bc ON bp.bom_config_id = bc.id
                WHERE bp.unit_family_id = %s
                  AND bp.is_active = True AND bp.is_deleted = False
                  AND bc.is_active = True AND bc.is_deleted = False;
            """, (unit_family_id,))
            rows = cur.fetchall()
            
        def extract_fields(rule_dict):
            if not isinstance(rule_dict, dict):
                return
            if "field" in rule_dict:
                fields.add(rule_dict["field"])
            for key in ("rules", "AND", "OR"):
                if key in rule_dict and isinstance(rule_dict[key], list):
                    for sub_rule in rule_dict[key]:
                        extract_fields(sub_rule)
                        
        for row in rows:
            pred = row[0]
            if pred:
                extract_fields(pred)
                
        # Base coordinate and guard attributes are always whitelisted
        fields.update(["nominal_capacity_kw", "digit_8_power", "cabinet_style", "cooling_config", "cooling", "fla", "mop", "sccr", "unit_name", "unit_description", "electrical_specs"])
        return fields

    def _fetch_components_for_family(self, unit_family_id: str) -> List[Dict[str, Any]]:
        """Queries components and their configurations for a unit family."""
        with self.conn.cursor() as cur:
            cur.execute("""
                SELECT 
                    bp.id AS bom_pattern_id,
                    mpn.name AS part_number,
                    mpn.description AS part_description,
                    bc.uom,
                    bc.rule_predicate_json,
                    bc.is_base_feature,
                    c.component_name,
                    cat.name AS category_name,
                    q.name AS base_quantity,
                    r.name AS routing_name,
                    r.routing_type
                FROM bom_patterns bp
                JOIN bom_configs bc ON bp.bom_config_id = bc.id
                JOIN components c ON bc.component_id = c.id
                LEFT JOIN categories cat ON c.category_id = cat.id
                LEFT JOIN quantities q ON bc.quantity_id = q.id
                LEFT JOIN routings r ON bc.routing_id = r.id
                LEFT JOIN misys_part_numbers mpn ON bp.misys_part_number_id = mpn.id
                WHERE bp.unit_family_id = %s
                  AND bp.is_active = True AND bp.is_deleted = False
                  AND bc.is_active = True AND bc.is_deleted = False;
            """, (unit_family_id,))
            
            colnames = [desc[0] for desc in cur.description]
            rows = cur.fetchall()
            return [dict(zip(colnames, r)) for r in rows]

    def _render_comment(self, component_name: str) -> str:
        """Generates localized operations comment based on keywords in component_name."""
        name_lower = component_name.lower()
        if any(kw in name_lower for kw in ["stand", "leak", "detector", "cable", "shipped loose"]):
            return "Shipped Loose"
        elif "fan" in name_lower:
            return "Supply Fan"
        elif "pump" in name_lower:
            return "Condensate Pump"
        elif any(kw in name_lower for kw in ["transformer", "xfmr"]):
            return "TRF-CC"
        elif "phase" in name_lower:
            return "Phase Monitor"
        return ""
