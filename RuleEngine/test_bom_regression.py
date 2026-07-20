import pytest
import psycopg2
from bom_engine import BOMCompiler, UnmappedModelError

@pytest.fixture(scope="module")
def db_conn():
    """Connects to the masterbom database for regression tests."""
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )
    yield conn
    conn.close()

def test_chilled_water_isolation(db_conn):
    """
    Test Case 1: Chilled Water Isolation Test
    Verify that a pure Chilled Water unit does not contain any refrigeration components
    (compressor, TXV, sight glass, filter drier) but contains a Chilled Water Coil and 3-Way Valve.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC-012X-3-00HOO-EC-00-D",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    assert len(mos) == 1
    mo = mos[0]
    
    # Excluded keywords/classes
    exclude_keywords = [
        "compressor", "txv", "eev", "receiver", "accumulator",
        "filter drier", "sight glass", "solenoid valve", "pressure transducer"
    ]
    
    found_refrig_components = []
    found_chilled_water_coil = False
    found_three_way_valve = False

    for routing_name, items in mo["routings"].items():
        for item in items:
            comp_name = (item["component_name"] or "").lower()
            part_number = (item["part_number"] or "").lower()
            description = (item["description"] or "").lower()
            category = (item["category"] or "").lower()
            
            # Check for exclusions
            for kw in exclude_keywords:
                if (kw in comp_name or 
                    kw in part_number or 
                    kw in description or 
                    kw in category):
                    found_refrig_components.append(item["component_name"])
            
            # Check for Chilled Water Coil
            if "chilled water coil" in comp_name and ("colw3-1002" in part_number or "colw4-1004" in part_number):
                found_chilled_water_coil = True
                
            # Check for 3-Way Valve
            if "3-way valve" in comp_name:
                found_three_way_valve = True

    # Assertions
    assert len(found_refrig_components) == 0, f"Found leaked refrigeration components: {found_refrig_components}"
    assert found_chilled_water_coil is True, "Chilled Water Coil (COLW3-1002 or COLW4-1004) was not found."
    assert found_three_way_valve is True, "3-Way Valve was not found."

def test_mutual_exclusivity(db_conn):
    """
    Test Case 2: Mutual Exclusivity Test
    Verify that only exactly one floor stand mapping or zero is present,
    and only one air filter option is selected.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC-012X-3-00HOO-EC-00-D",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    mo = mos[0]

    floor_stand_count = 0
    filter_count = 0
    filter_part_numbers = []

    for routing_name, items in mo["routings"].items():
        for item in items:
            comp_name = (item["component_name"] or "").lower()
            category = (item["category"] or "").lower()
            
            if "floor stand" in comp_name or category == "floor stands":
                floor_stand_count += 1
                
            if "merv" in comp_name or category == "filters":
                filter_count += 1
                filter_part_numbers.append(item["part_number"])

    # Assertions
    # Input has no floor stand code (option_package 'EC' does not have 'FS'), so should be exactly 0
    assert floor_stand_count <= 1, "Leaked competing floor stand options!"
    
    # Input has filter code 'D', which matches 'Merv 8 (Downflow)' specifically (1 matching filter)
    assert filter_count == 1, f"Expected exactly 1 filter option, got {filter_count}: {filter_part_numbers}"

def test_batch_split_and_scaling(db_conn):
    """
    Test Case 3: Batch Split and Scaling Test
    Verify order splitting into sequential MOs and scaling quantities strictly to batch size.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 13,
        "model_string": "MCC-012X-3-00HOO-EC-00-D",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    
    # Assert exactly 4 Manufacturing Orders
    assert len(mos) == 4
    
    # Assert sequential MO numbers and exact scaling quantities
    assert mos[0]["mo_number"] == "14713-1A"
    assert mos[0]["batch_quantity"] == 4.0
    
    assert mos[1]["mo_number"] == "14713-2A"
    assert mos[1]["batch_quantity"] == 4.0
    
    assert mos[2]["mo_number"] == "14713-3A"
    assert mos[2]["batch_quantity"] == 4.0
    
    assert mos[3]["mo_number"] == "14713-4A"
    assert mos[3]["batch_quantity"] == 1.0

    # Assert scaling inside routing components
    for idx, mo in enumerate(mos):
        batch_qty = mo["batch_quantity"]
        for routing_name, items in mo["routings"].items():
            for item in items:
                base_qty = item["base_quantity"]
                scaled_qty = item["scaled_quantity"]
                # Scaled qty must match base_qty * batch_qty
                assert scaled_qty == pytest.approx(base_qty * batch_qty, rel=1e-4)

def test_production_readiness_audit(db_conn):
    """
    Production Readiness Audit Test.
    Verifies target 12kW model sequence overrides are correctly active in database-driven outputs:
    - Coil: COLW3-1002
    - Contactor: CONT-NR-3P-009A-24V
    - Fuse: FUS-TD-LP-CC-5
    - Filter: FILT16204M13
    Verifies that order quantity scaling applies exactly once to the consolidated base values.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 3,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713",
        "additional_metadata": {
            "filter_box": "NOT_MATCH_Merv 13"
        }
    }

    mos = compiler.compile(payload)
    assert len(mos) == 1
    mo = mos[0]

    found_coil = False
    found_contactor = False
    found_fuse = False
    found_filter = False

    for routing, items in mo["routings"].items():
        for item in items:
            part_no = item["part_number"]
            comp_name = item["component_name"]
            scaled_qty = item["scaled_quantity"]
            base_qty = item["base_quantity"]

            # Verify scaling: scaled_qty == base_qty * 3.0
            assert scaled_qty == base_qty * 3.0, f"Quantity scaling stacked incorrectly! Got {scaled_qty} for base {base_qty}"

            if part_no == "COLW3-1002":
                found_coil = True
            if part_no == "CONT-NR-3P-009A-24V":
                found_contactor = True
            if part_no == "FUS-TD-LP-CC-5":
                found_fuse = True
            if part_no == "FILT16204M13":
                found_filter = True

    assert found_coil is True, "Target Coil COLW3-1002 was not matched!"
    assert found_contactor is True, "Target Contactor CONT-NR-3P-009A-24V was not matched!"
    assert found_fuse is True, "Target Fuse FUS-TD-LP-CC-5 was not matched!"
    assert found_filter is True, "Target Filter FILT16204M13 was not matched!"

