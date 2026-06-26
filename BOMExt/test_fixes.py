import sys
import os

# Ensure project path is in sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from field_parser import parse_column_text, parse_label_value_line

def run_tests():
    print("Running Integration Tests for Fixes 1-7...\n")
    
    # TEST 1 (Fix 1 - Duplicate Key)
    try:
        lines = [
            "Equipment Detail",
            "Refrigerant Type   R-454B (UL 60335-2-40)",
            "Condenser Family   No Split Condensing Section",
            "Refrigerant Type   No Split Condenser",
        ]
        result = parse_column_text(lines)
        assert result["Equipment Detail"]["fields"]["Refrigerant Type"] == "R-454B (UL 60335-2-40)", \
            f"Expected 'R-454B (UL 60335-2-40)', got {result['Equipment Detail']['fields'].get('Refrigerant Type')}"
        assert "No Split Condenser" in result["Equipment Detail"]["duplicate_fields"]["Refrigerant Type"], \
            f"Expected 'No Split Condenser' in duplicates, got {result['Equipment Detail']['duplicate_fields'].get('Refrigerant Type')}"
        print("TEST 1 (Duplicate Key): PASS")
    except AssertionError as e:
        print(f"TEST 1 (Duplicate Key): FAIL - {e}")
    except Exception as e:
        print(f"TEST 1 (Duplicate Key): ERROR - {e}")

    # TEST 2 (Fix 2 - Noise)
    try:
        noisy_lines = [
            "Electrical Data",
            "Unit Power   277/1/60",
            "www.aboveair.com",
            "sales@aboveair.com",
            "Ph: 301-874-1130",
            "5179 Mountville Road",
        ]
        result = parse_column_text(noisy_lines)
        assert len(result["Electrical Data"]["fields"]) == 1, \
            f"Expected 1 field, got {len(result['Electrical Data']['fields'])}"
        assert result["Electrical Data"]["fields"]["Unit Power"] == "277/1/60", \
            f"Expected '277/1/60', got {result['Electrical Data']['fields'].get('Unit Power')}"
        all_notes = result["Electrical Data"].get("notes", [])
        assert not any("aboveair" in n.lower() for n in all_notes), \
            f"Noised lines leaked to notes: {all_notes}"
        print("TEST 2 (Noise Filtering): PASS")
    except AssertionError as e:
        print(f"TEST 2 (Noise Filtering): FAIL - {e}")
    except Exception as e:
        print(f"TEST 2 (Noise Filtering): ERROR - {e}")

    # TEST 3 (Fix 4 - Bullet continuation)
    try:
        lines = [
            "Control Sequence",
            "● MC-2000S, BACnet/Modbus Enabled Controller for",
            "Computer-Room DX systems",
            "Sensors & Displays",
            "● Standard Unit Mounted Display",
        ]
        result = parse_column_text(lines)
        bullet_items = result["Control Sequence"]["bullet_items"]
        assert any("Computer-Room DX systems" in b for b in bullet_items), \
            f"Expected continuation in bullet items, got {bullet_items}"
        assert "Computer-Room DX systems" not in result, \
            "Expected 'Computer-Room DX systems' to be consumed and not a section"
        print("TEST 3 (Bullet Continuation): PASS")
    except AssertionError as e:
        print(f"TEST 3 (Bullet Continuation): FAIL - {e}")
    except Exception as e:
        print(f"TEST 3 (Bullet Continuation): ERROR - {e}")

    # TEST 4 (Fix 5 - Motor kW fallback split)
    try:
        line = "Motor kW / FLA (Each) 1.0 kW / 3.7 FLA"
        res = parse_label_value_line(line)
        assert res is not None, "Expected valid split, got None"
        label, value = res
        assert label == "Motor kW / FLA (Each)", f"Expected 'Motor kW / FLA (Each)', got '{label}'"
        assert value == "1.0 kW / 3.7 FLA", f"Expected '1.0 kW / 3.7 FLA', got '{value}'"
        print("TEST 4 (Motor kW Fallback Split): PASS")
    except AssertionError as e:
        print(f"TEST 4 (Motor kW Fallback Split): FAIL - {e}")
    except Exception as e:
        print(f"TEST 4 (Motor kW Fallback Split): ERROR - {e}")

if __name__ == "__main__":
    run_tests()
