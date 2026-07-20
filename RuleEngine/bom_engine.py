import re
from typing import List, Dict, Any

class DatabaseBOMRuleEngine:
    def __init__(self, db_connection, extracted_data: Dict[str, Any]):
        """
        Initializes the engine with an active relational database connection handle.
        """
        self.conn = db_connection
        self.data = extracted_data
        
        self.model_number = self.data.get("model_number")
        self.cooling_capacity = self.data.get("cooling_capacity") or ""
        self.main_power = self.data.get("main_power") or ""
        self.refrigerant = self.data.get("refrigerant_type") or "None Selected"
        
        print("\n🔍 [STEP 1: TEXT PARAMETER EXTRACTION]")
        self.tonnage = self._parse_tonnage()
        self.voltage_phase = self._parse_voltage_phase()
        
        print(f"  ├── Raw Capacity Input: '{self.cooling_capacity}'")
        print(f"  │   └── Reconstructed Size (Target size.name) -> '{self.tonnage}'")
        print(f"  ├── Raw Power Input:    '{self.main_power}'")
        print(f"  │   └── Aligned Power String (Target power_supplies.name) -> '{self.voltage_phase}'")
        print(f"  └── Model Extracted:    '{self.model_number}'")

    def _parse_tonnage(self) -> str:
        match = re.search(r'(\d+\.\d+|\d+)\s*tons?', self.cooling_capacity, re.IGNORECASE)
        kw_match = re.search(r'(\d+)\s*kW', self.cooling_capacity, re.IGNORECASE)
        
        kw_val = kw_match.group(1) if kw_match else "35"
        tons_val = match.group(1) if match else "10.0"
        
        if '.' not in tons_val:
            tons_val = f"{float(tons_val):.1f}"
            
        return f"{tons_val}-Ton / {kw_val} kW"

    def _parse_voltage_phase(self) -> str:
        if self.main_power:
            return self.main_power.strip()
        return "208/3/60"

    def _evaluate_level_2_rules(self, max_bom_records: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        LEVEL 2 DYNAMIC FILTERING ENGINE:
        Filters the maximum BOM component set based on explicit sales quote rules.
        """
        print("\n⚡ [STEP 3: RUNNING LEVEL 2 DYNAMIC COMPONENT FILTER RULES]")
        filtered_bom = []

        # Pull quote settings strings
        cooling_config = (self.data.get("cooling_configuration") or "").lower()
        capacity_control = (self.data.get("cooling_capacity_control") or "").lower()
        fan_type = (self.data.get("fan_type") or "").lower()
        filter_options = (self.data.get("filter_options") or "").lower()
        air_pattern = (self.data.get("air_handling_air_pattern") or "").lower()
        humidification = (self.data.get("humidification") or "").lower()
        condensate_pump = (self.data.get("unit_mounted_condensate_pump") or "").lower()
        leak_detector = (self.data.get("water_leak_detectors") or "").lower()
        spare_filters = (self.data.get("spare_filters") or "").lower()
        life_safety = (self.data.get("life_safety_options") or "").lower()
        floor_stand_option = (self.data.get("floor_stands") or "").lower()

        print(f"  ├── Quote Cooling Configuration:     '{self.data.get('cooling_configuration')}'")
        print(f"  ├── Quote Cooling Capacity Control:  '{self.data.get('cooling_capacity_control')}'")
        print(f"  ├── Quote Supply Fan Type:           '{self.data.get('fan_type')}'")
        print(f"  ├── Quote Filter Option:             '{self.data.get('filter_options')}'")
        print(f"  ├── Quote Air Pattern:               '{self.data.get('air_handling_air_pattern')}'")
        print(f"  ├── Quote Humidification:            '{self.data.get('humidification')}'")
        print(f"  ├── Quote Condensate Pump:           '{self.data.get('unit_mounted_condensate_pump')}'")
        print(f"  ├── Quote Water Leak Detector:       '{self.data.get('water_leak_detectors')}'")
        print(f"  ├── Quote Spare Filters Specified:   '{self.data.get('spare_filters')}'")
        print(f"  ├── Quote Life Safety Configuration: '{self.data.get('life_safety_options')}'")
        print(f"  ├── Quote Floor Stand Configuration: '{self.data.get('floor_stands')}'")

        for item in max_bom_records:
            comp_name = item["component_name"].strip()
            comp_name_lower = comp_name.lower()
            category = (item["category"] or "").lower()
            keep_component = False
            rule_reason = ""

            # -----------------------------------------------------------------
            # RULE 1: CHILLED WATER COOLING COIL RULE
            # -----------------------------------------------------------------
            is_target_cooling_coil = (
                ("chilled water" in comp_name_lower and "coil" in comp_name_lower) or
                ("cooling" in comp_name_lower and "coil" in comp_name_lower)
            ) and not any(exclude in comp_name_lower for exclude in ["hot water", "reheat", "freecooling", "electrical", "stator", "dc coil"])

            if is_target_cooling_coil:
                is_standard_chilled_water_category = "chilled water" in category and not any(
                    exclude in category for exclude in ["dual cool", "free cool", "freecooling"]
                )
                if "chilled water" in cooling_config and is_standard_chilled_water_category:
                    keep_component = True
                    rule_reason = "Matched Target Chilled Water Cooling Coil"

            # -----------------------------------------------------------------
            # RULE 2: CHILLED WATER CAPACITY CONTROL VALVE RULE
            # -----------------------------------------------------------------
            elif "valve" in comp_name_lower:
                is_standard_chilled_water_valve = "chilled water" in category and not any(
                    exclude in category for exclude in ["condenser", "freecooling", "dual cool", "free cool", "heating"]
                ) and not any(
                    exclude in comp_name_lower for exclude in ["fc valve", "dc valve", "hot water"]
                )

                if is_standard_chilled_water_valve:
                    is_generic_valve_requested = "chilled water valve" in capacity_control or "control valve" in capacity_control
                    
                    if "3-way" in comp_name_lower or "3 way" in comp_name_lower:
                        if "3-way" in capacity_control or "3 way" in capacity_control:
                            keep_component = True
                            rule_reason = "Selected Chilled Water 3-Way Control Valve"
                    else:
                        if "2-way" in capacity_control or "2 way" in capacity_control or (is_generic_valve_requested and "3-way" not in capacity_control):
                            keep_component = True
                            rule_reason = "Selected Chilled Water 2-Way Control Valve (Direct Match/Fallback)"

            # -----------------------------------------------------------------
            # RULE 3: SUPPLY AIR FAN TYPE RULE
            # -----------------------------------------------------------------
            elif any(keyword in comp_name_lower for keyword in ["fan", "motor", "impeller", "wheel", "cone"]):
                is_supply_fan_candidate = "supply" in comp_name_lower or "air-handling" in category or "ec fan" in comp_name_lower
                if is_supply_fan_candidate:
                    if any(x in fan_type for x in ["ec dd backward-inclined", "backward-inclined", "backward inclined", "ec dd backward"]):
                        if any(x in comp_name_lower for x in ["ec", "backward", "impeller", "cone", "fan", "contactor"]):
                            keep_component = True
                            rule_reason = "Selected EC Backward-Inclined Fan Component Assembly"

            # -----------------------------------------------------------------
            # RULE 4: AIR FILTER DYNAMIC SELECTION (EXPLICIT SEGREGATION)
            # -----------------------------------------------------------------
            elif comp_name_lower.startswith("merv") or "filter" in category:
                if not any(x in comp_name_lower for x in ["spare", "drier", "switch"]):
                    target_merv = "merv 8" if ("merv 8" in filter_options or "merv-8" in filter_options) else ("merv 13" if ("merv 13" in filter_options or "merv-13" in filter_options) else None)
                    air_pattern_clean = air_pattern.replace("-", "").replace(":", "")
                    
                    target_airflow = "downflow" if ("downflow" in air_pattern_clean or "down flow" in air_pattern_clean) else ("upflow front return" if ("upflow" in air_pattern_clean and "front" in air_pattern_clean) else ("upflow rear return" if ("upflow" in air_pattern_clean and "rear" in air_pattern_clean) else None))

                    if target_merv and target_airflow:
                        expected_merv_prefix = "merv 8" if target_merv == "merv 8" else "merv 13"
                        merv_match = expected_merv_prefix in comp_name_lower
                        
                        if "downflow" in target_airflow:
                            airflow_match = "downflow" in comp_name_lower or "down flow" in comp_name_lower
                        elif "front" in target_airflow:
                            airflow_match = "front" in comp_name_lower or "ufr" in comp_name_lower
                        elif "rear" in target_airflow:
                            airflow_match = "rear" in comp_name_lower or "urr" in comp_name_lower
                        else:
                            airflow_match = False

                        if merv_match and airflow_match:
                            keep_component = True
                            rule_reason = f"Selected precise functional filter variant: {comp_name}"

            # -----------------------------------------------------------------
            # RULE 5: DYNAMIC CONDENSATE PUMP SELECTION
            # -----------------------------------------------------------------
            elif "pump" in comp_name_lower or "condensate" in comp_name_lower or " cp" in comp_name_lower:
                is_auxiliary_switch = "switch" in comp_name_lower or "float" in comp_name_lower
                is_large_profile_requested = "large profile" in condensate_pump or "large" in condensate_pump
                has_humidifier = "no humidifier" not in humidification and ("humidifier" in humidification or "steam" in humidification)
                is_plenum_rated_requested = "plenum" in condensate_pump

                if is_auxiliary_switch:
                    if is_large_profile_requested:
                        keep_component = True
                        rule_reason = "Selected Condensate Pan Safety Float Switch"
                
                elif is_large_profile_requested:
                    is_comp_high_temp = any(x in comp_name_lower for x in ["high temp", "hi temp", "hi-temp", "hight temp"])
                    is_comp_plenum = "plenum" in comp_name_lower

                    if has_humidifier and is_plenum_rated_requested:
                        if is_comp_high_temp and is_comp_plenum:
                            keep_component = True
                            rule_reason = "Selected Large Profile, Plenum Rated, High Temp Condensate Pump"
                    elif has_humidifier and not is_plenum_rated_requested:
                        if is_comp_high_temp and not is_comp_plenum:
                            keep_component = True
                            rule_reason = "Selected Large Profile, High Temp Condensate Pump"
                    else:
                        if not is_comp_high_temp and not is_comp_plenum:
                            keep_component = True
                            rule_reason = "Selected Standard Large Profile Condensate Pump"

            # -----------------------------------------------------------------
            # RULE 6: WATER LEAK DETECTION SYSTEM RULE
            # -----------------------------------------------------------------
            elif "leak" in comp_name_lower or "water detector" in comp_name_lower or "leak detection" in comp_name_lower:
                is_leak_detector_requested = leak_detector and leak_detector != "none"
                
                if is_leak_detector_requested:
                    is_probe_type = "probe" in leak_detector or "spot" in leak_detector
                    is_cable_type = "cable" in leak_detector or "25ft" in leak_detector or "25' lift" in leak_detector

                    is_comp_probe = "probe" in comp_name_lower or "spot" in comp_name_lower
                    is_comp_cable = "cable" in comp_name_lower or "25ft" in comp_name_lower or "rope" in comp_name_lower

                    if is_probe_type:
                        if is_comp_probe and not is_comp_cable:
                            keep_component = True
                            rule_reason = "Selected Probe/Spot Type Water Leak Detector"
                    elif is_cable_type:
                        if is_comp_cable and not is_comp_probe:
                            keep_component = True
                            rule_reason = "Selected 25FT Cable Type Water Leak Detector"
                    else:
                        keep_component = True
                        rule_reason = "Selected General Water Leak Detection Component"

            # -----------------------------------------------------------------
            # RULE 7: DYNAMIC SPARE FILTER MATRIX MATCH
            # -----------------------------------------------------------------
            elif "spare" in comp_name_lower or "extra filter" in comp_name_lower:
                is_spare_specified = spare_filters and spare_filters != "none" and "no spare" not in spare_filters
                
                if is_spare_specified:
                    target_merv = "merv 8" if ("merv 8" in spare_filters or "merv 8" in filter_options) else ("merv 13" if ("merv 13" in spare_filters or "merv 13" in filter_options) else None)
                    
                    if target_merv:
                        merv_label = "merv 8" if target_merv == "merv 8" else "merv 13"
                        if merv_label in comp_name_lower:
                            keep_component = True
                            rule_reason = f"Selected dynamic Spare Filter media pack matching: {comp_name}"
                    else:
                        keep_component = True
                        rule_reason = "Selected baseline customized Spare Filter kit"

            # -----------------------------------------------------------------
            # RULE 8: FIRESTAT PROTECTION MODULE
            # -----------------------------------------------------------------
            elif "firestat" in comp_name_lower or "fire stat" in comp_name_lower:
                is_firestat_requested = "firestat" in life_safety or "fire stat" in life_safety
                
                if is_firestat_requested:
                    keep_component = True
                    rule_reason = "Selected Life Safety Firestat Switch Assembly"

            # -----------------------------------------------------------------
            # RULE 9: DYNAMIC FLOOR STAND MODULE (STRICT MUTUAL EXCLUSION)
            # -----------------------------------------------------------------
            elif "floor stand" in comp_name_lower or "base stand" in comp_name_lower:
                is_stand_requested = floor_stand_option and floor_stand_option != "none" and "no floor stand" not in floor_stand_option
                
                if is_stand_requested:
                    height_match = re.search(r'(\d+)\s*(?:"|in|inch|H)', floor_stand_option, re.IGNORECASE)
                    target_height = f'{height_match.group(1)}"' if height_match else None
                    
                    has_turning_vane_requested = "turning vane" in floor_stand_option or " vane" in floor_stand_option or "tv" in floor_stand_option
                    comp_has_turning_vane = "vane" in comp_name_lower or "tv" in comp_name_lower
                    
                    if target_height and target_height in comp_name:
                        if has_turning_vane_requested:
                            if comp_has_turning_vane:
                                keep_component = True
                                rule_reason = f"Selected exact matching Floor Stand Height + Turning Vane package: {comp_name}"
                        else:
                            if not comp_has_turning_vane:
                                keep_component = True
                                rule_reason = f"Selected precise standalone Floor Stand Height option: {comp_name}"

            if keep_component:
                print(f"  ✅ [KEEP] {item['component_name']} ({rule_reason})")
                filtered_bom.append(item)

        print(f"  └── Filtering complete. Kept {len(filtered_bom)} out of {len(max_bom_records)} components.")
        return filtered_bom

    def resolve_level_1_from_db(self) -> Dict[str, Any]:
        cursor = self.conn.cursor()
        
        print("\n⚙️  [STEP 2: EXECUTING UNIT FAMILY LOOKUP FILTER]")
        family_query = """
            SELECT a.id, d.name, b.name, c.name 
            FROM public.unit_families a
            INNER JOIN public.models d ON a.model_id = d.id
            INNER JOIN public.sizes b ON a.size_id = b.id
            INNER JOIN public.power_supplies c ON a.power_supply_id = c.id
            WHERE b.name = %s AND c.name = %s
            LIMIT 1;
        """
        
        cursor.execute(family_query, (self.tonnage, self.voltage_phase))
        family_row = cursor.fetchone()
        
        if not family_row:
            print("  ❌ Result: No match found inside public.unit_families.")
            cursor.close()
            return {
                "status": "FAILURE",
                "message": f"No matching unit family found in database for Size: '{self.tonnage}' and Power Supply: '{self.voltage_phase}'."
            }
            
        unit_family_uuid = family_row[0]
        matched_model_name = family_row[1]
        matched_size_name = family_row[2]
        matched_power_name = family_row[3]

        print("  ✅ Result: Unit Family Located successfully!")
        print(f"  ├── unit_family_id: {unit_family_uuid}")
        print(f"  ├── model.name:     {matched_model_name}")

        bom_query = """
            SELECT 
                bp.id AS pattern_id,
                c.name AS component_name,
                cat.name AS category_name,
                q.name AS quantity_label,
                r.name AS routing_step,
                mpn.id AS misys_part_uuid,
                mpn.name AS misys_part_number,
                mpn.description AS misys_description
            FROM public.bom_patterns bp
            INNER JOIN public.bom_configs bc ON bp.bom_config_id = bc.id
            INNER JOIN public.components c ON bc.component_id = c.id
            LEFT JOIN public.categories cat ON c.category_id = cat.id
            LEFT JOIN public.quantities q ON bc.quantity_id = q.id
            LEFT JOIN public.routings r ON bc.routing_id = r.id
            INNER JOIN public.misys_part_numbers mpn ON bp.misys_part_number_id = mpn.id
            WHERE bp.unit_family_id = %s
              AND bp.is_active = true 
              AND bp.is_deleted = false;
        """
        
        cursor.execute(bom_query, (unit_family_uuid,))
        records = cursor.fetchall()
        
        max_bom_items = []
        for row in records:
            max_bom_items.append({
                "bom_pattern_id": row[0],
                "component_name": row[1],
                "category": row[2],
                "quantity": row[3],
                "routing": row[4],
                "misys_part_id": row[5],
                "misys_part_number": row[6],
                "misys_description": row[7]
            })
            
        cursor.close()

        dynamic_filtered_bom = self._evaluate_level_2_rules(max_bom_items)

        return {
            "status": "SUCCESS",
            "unit_family_context": {
                "unit_family_id": unit_family_uuid,
                "model_name": matched_model_name,
                "size_name": matched_size_name,
                "power_supply_name": matched_power_name,
                "searched_criteria": {
                    "tonnage_size": self.tonnage,
                    "voltage_phase": self.voltage_phase,
                    "refrigerant": self.refrigerant
                }
            },
            "resolved_database_bom": dynamic_filtered_bom
        }