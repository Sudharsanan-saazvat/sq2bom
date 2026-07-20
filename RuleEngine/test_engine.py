import psycopg2
import json
from nomenclature import NomenclatureParser
from evaluator import evaluate_predicate
from compiler import BOMCompiler, UnmappedModelError

def run_tests():
    # 1. Establish DB Connection
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )
    
    print("--- Running Test 1: Nomenclature Parser ---")
    parser = NomenclatureParser(conn)
    # Testing clean tokenizer and segment matching
    model_str = "MCC-018R-4-0000--0JC0CA-AA-AAD-0------------------------CT1A100P00000000001"
    features = parser.parse(model_str)
    print("Parsed features:")
    print(json.dumps(features, indent=2))
    
    # Assert features are correctly extracted
    assert features["cabinet_cooling_prefix"] == "MCC"
    assert features["cabinet"] == "MC"
    assert features["cooling"] == "C"
    assert features["nominal_capacity"] == "018"
    assert features["cooling_valve"] == "R"
    assert features["power_supply_digit"] == "4"
    assert features["heat_type"] == "00"
    assert features["humidifier"] == "0"
    assert features["economizer"] == "0"
    assert features["option_package"] == "0JC0CA"
    assert features["construction"] == "AA"
    assert features["filter_box"] == "AAD"
    assert features["refrigerant"] == "0"
    print("Test 1 Passed!\n")

    print("--- Running Test 2: Predicate Evaluator ---")
    # Test EQUALS
    assert evaluate_predicate({"field": "power_supply_digit", "operator": "EQUALS", "value": "4"}, features) is True
    assert evaluate_predicate({"field": "power_supply_digit", "operator": "EQUALS", "value": "3"}, features) is False
    
    # Test CONTAINS
    assert evaluate_predicate({"field": "option_package", "operator": "CONTAINS", "value": "JC"}, features) is True
    assert evaluate_predicate({"field": "option_package", "operator": "CONTAINS", "value": "XX"}, features) is False
    
    # Test NOT_CONTAINS
    assert evaluate_predicate({"field": "option_package", "operator": "NOT_CONTAINS", "value": "XX"}, features) is True
    assert evaluate_predicate({"field": "option_package", "operator": "NOT_CONTAINS", "value": "JC"}, features) is False
    
    # Test list of conditions (AND logic)
    multi_rule = [
        {"field": "cooling", "operator": "EQUALS", "value": "C"},
        {"field": "option_package", "operator": "CONTAINS", "value": "JC"}
    ]
    assert evaluate_predicate(multi_rule, features) is True
    
    multi_rule_fail = [
        {"field": "cooling", "operator": "EQUALS", "value": "C"},
        {"field": "option_package", "operator": "CONTAINS", "value": "XX"}
    ]
    assert evaluate_predicate(multi_rule_fail, features) is False
    print("Test 2 Passed!\n")

    print("--- Running Test 3: Manufacturing Order Core Compiler ---")
    compiler = BOMCompiler(conn)
    payload = {
        "total_quantity": 13,
        "model_string": model_str,
        "size": "5.0-Ton / 18 kW",
        "power_supply": "460/3/60",
        "model": "MC_-018__-4",
        "base_order_number": "14713"
    }
    
    mos = compiler.compile(payload)
    print(f"Compiled {len(mos)} Manufacturing Orders.")
    
    # Assert batch slicing
    assert len(mos) == 4
    assert mos[0]["mo_number"] == "14713-1A"
    assert mos[0]["batch_quantity"] == 4.0
    assert mos[1]["mo_number"] == "14713-2A"
    assert mos[1]["batch_quantity"] == 4.0
    assert mos[2]["mo_number"] == "14713-3A"
    assert mos[2]["batch_quantity"] == 4.0
    assert mos[3]["mo_number"] == "14713-4A"
    assert mos[3]["batch_quantity"] == 1.0
    
    # Verify comments and scaled quantities in the first batch
    first_mo = mos[0]
    print("\nFirst MO Routings:")
    for routing_name, items in first_mo["routings"].items():
        print(f"  Routing: {routing_name}")
        for item in items:
            print(f"    - Component: {item['component_name']}")
            print(f"      Part Number: {item['part_number']}")
            print(f"      UoM: {item['uom']}")
            print(f"      Base Qty: {item['base_quantity']}, Scaled Qty: {item['scaled_quantity']}")
            print(f"      Comment: '{item['comment']}'")
            
            # Assert scaling
            assert item["scaled_quantity"] == item["base_quantity"] * 4.0
            
            # Assert comments
            name_lower = item["component_name"].lower()
            if any(kw in name_lower for kw in ["stand", "leak", "detector", "cable"]):
                assert item["comment"] == "Shipped Loose"
            elif "fan" in name_lower:
                assert item["comment"] == "Supply Fan"
            elif "pump" in name_lower:
                assert item["comment"] == "Condensate Pump"
            elif any(kw in name_lower for kw in ["transformer", "xfmr"]):
                assert item["comment"] == "TRF-CC"
            elif "phase" in name_lower:
                assert item["comment"] == "Phase Monitor"

    print("\nTest 3 Passed!\n")
    
    print("--- Running Test 4: Unmapped Model Error Trapping ---")
    bad_payload = {
        "total_quantity": 2,
        "model_string": model_str,
        "size": "99-Ton / 99 kW", # Invalid size
        "power_supply": "460/3/60",
        "model": "MC_-018__-4",
        "base_order_number": "14713"
    }
    
    try:
        compiler.compile(bad_payload)
        raise AssertionError("UnmappedModelError was not raised for invalid size!")
    except UnmappedModelError as e:
        print(f"Successfully caught expected error: {e}")
        
    print("Test 4 Passed!\n")
    
    conn.close()
    print("All tests completed successfully!")

if __name__ == "__main__":
    run_tests()
