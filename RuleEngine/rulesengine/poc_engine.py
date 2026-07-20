import json

def load_json(filename):
    with open(filename, 'r') as f:
        return json.load(f)

def generate_bom(user_input, db):
    print("--- Starting BOM Generation Engine ---")
    
    # 1. Resolve the Unit Family Matrix Node
    resolved_family = None
    for uf in db["unit_families"]:
        if (uf["model_id"] == user_input["model_id"] and
            uf["size_id"] == user_input["size_id"] and
            uf["power_supply_id"] == user_input["power_supply_id"] and
            uf["refrigerant"] == user_input["refrigerant"]):
            resolved_family = uf
            break
            
    if not resolved_family:
        raise Exception("Configuration Error: No valid Unit Family matches these selections.")
        
    print(f"Matched Matrix Context: Unit Family ID -> {resolved_family['id']}")
    
    # 2. Extract matching patterns linked to this configuration matrix
    matching_patterns = [bp for bp in db["bom_patterns"] if bp["unit_family_id"] == resolved_family["id"]]
    print(f"Found {len(matching_patterns)} engineering patterns associated.")

    # 3. Resolve components, quantities, and routings (BOM Configs)
    final_bom = []
    config_lookup = {bc["id"]: bc for bc in db["bom_configs"]}
    
    for pattern in matching_patterns:
        config_id = pattern["bom_config_id"]
        if config_id in config_lookup:
            config_detail = config_lookup[config_id]
            
            # Formulate output row matching your ERD intent
            bom_line = {
                "misys_part_number": pattern["misys_part_number_id"],
                "component_name": config_detail["component_name"],
                "quantity": config_detail["quantity_val"],
                "routing_step": config_detail["routing_id"]
            }
            final_bom.append(bom_line)
            
    return final_bom

# Run the POC
if __name__ == "__main__":
    mock_db = load_json("mock_db.json")
    user_selection = load_json("input.json")
    
    output_bom = generate_bom(user_selection, mock_db)
    
    print("\n--- Final Output BOM Structure Generated ---")
    print(json.dumps(output_bom, indent=2))