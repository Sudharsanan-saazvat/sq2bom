import pytest
import psycopg2
from bom_engine import BOMCompiler

@pytest.fixture(scope="module")
def db_conn():
    """Connects to the masterbom database for continuous engine testing."""
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )
    yield conn
    conn.close()

def test_panel_assembly_uniqueness(db_conn):
    """
    Assert that unique base parts are checked against a uniqueness map before being appended.
    Verify that duplicate structural rows (like repeating Chilled Water Coils or Fan Cones) are prevented.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 13,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    for mo in mos:
        for routing, items in mo["routings"].items():
            seen_items = set()
            for item in items:
                part_no = item["part_number"]
                comp_name = item["component_name"]
                
                # Uniqueness key combines part_number (or component_name if None) and routing
                key = (part_no, routing) if part_no else (comp_name, routing)
                
                assert key not in seen_items, f"Found duplicate row in routing '{routing}': {comp_name} ({part_no})"
                seen_items.add(key)

def test_controllers_and_displays_mutually_exclusive(db_conn):
    """
    Verify standard graphic display vs 7" touchscreen and 28 I/O vs 42 I/O controllers
    are mutually exclusive and selected based on option package.
    """
    compiler = BOMCompiler(db_conn)
    
    # 1. Job 14713 (Option Package 'EC' -> does NOT contain 'FC')
    payload_14713 = {
        "total_quantity": 1,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }
    mo_14713 = compiler.compile(payload_14713)[0]
    
    found_28_io = False
    found_42_io = False
    found_std_display = False
    found_touch_display = False

    for routing, items in mo_14713["routings"].items():
        for item in items:
            comp_name = item["component_name"]
            part_no = item["part_number"]
            
            if part_no == "MC-M172-CNTRL-28":
                found_28_io = True
            if part_no == "MC-M172-CNTRL-42":
                found_42_io = True
            if comp_name == "Display (Standard)":
                found_std_display = True
            if comp_name == "7\" Touch Screen Display" and part_no == "MC-HMIST6400-DISPLAY":
                found_touch_display = True

    assert found_28_io is True, "28 IO Controller should be included for Job 14713"
    assert found_42_io is False, "42 IO Controller should not be included for Job 14713"
    assert found_std_display is True, "Standard Display should be included for Job 14713"
    assert found_touch_display is False, "7\" Touch Screen Display should not be included for Job 14713"

    # 2. Job 14905 (Option Package '0FC0C0' -> contains 'FC')
    payload_14905 = {
        "total_quantity": 1,
        "model_string": "MCC–035R–3–0000––0FC0C0–BA–AAD–0",
        "size": "10.0-Ton / 35 kW",
        "power_supply": "208/3/60",
        "model": "MC_-035__-3",
        "base_order_number": "14905"
    }
    mo_14905 = compiler.compile(payload_14905)[0]
    
    found_28_io = False
    found_42_io = False
    found_std_display = False
    found_touch_display = False

    for routing, items in mo_14905["routings"].items():
        for item in items:
            comp_name = item["component_name"]
            part_no = item["part_number"]
            
            if part_no == "MC-M172-CNTRL-28":
                found_28_io = True
            if part_no == "MC-M172-CNTRL-42":
                found_42_io = True
            if comp_name == "Display (Standard)":
                found_std_display = True
            if comp_name == "7\" Touch Screen Display" and part_no == "MC-HMIST6400-DISPLAY":
                found_touch_display = True

    assert found_28_io is False, "28 IO Controller should not be included for Job 14905"
    assert found_42_io is True, "42 IO Controller should be included for Job 14905"
    assert found_std_display is False, "Standard Display should not be included for Job 14905"
    assert found_touch_display is True, "7\" Touch Screen Display should be included for Job 14905"

def test_correct_scalar_multiplication(db_conn):
    """
    Verify that line-item quantities are derived strictly by multiplying the base column cell quantity
    solely by the allocated current order batch size (total_quantity = base_unit_qty * mo_batch_quantity).
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 13,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    for mo in mos:
        mo_batch_quantity = mo["batch_quantity"]
        
        # Verify that all component quantities scale strictly according to base_quantity * batch_quantity
        for routing, items in mo["routings"].items():
            for item in items:
                base_unit_qty = item["base_quantity"]
                scaled_qty = item["scaled_quantity"]
                
                expected_total = float(base_unit_qty) * float(mo_batch_quantity)
                assert scaled_qty == pytest.approx(expected_total, rel=1e-4)

def test_single_unit_quantities(db_conn):
    """
    Assert that for a 1-unit Manufacturing Order batch allocation, the final compiled part count
    for single-unit items (like the 3-Way Valve, Chilled Water Coil, and Digital Controllers)
    evaluates to exactly 1.00.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    mo = mos[0]
    
    found_3way = False
    found_coil = False
    found_controller = False
    
    for routing, items in mo["routings"].items():
        for item in items:
            comp_name = item["component_name"]
            part_no = (item["part_number"] or "")
            scaled_qty = item["scaled_quantity"]
            
            if comp_name == "3-Way Valve":
                found_3way = True
                assert scaled_qty == 1.00, f"Expected 3-Way Valve scaled quantity to be 1.00, got {scaled_qty}"
                
            if comp_name == "Chilled Water Coil":
                found_coil = True
                assert scaled_qty == 1.00, f"Expected Chilled Water Coil scaled quantity to be 1.00, got {scaled_qty}"
                
            if part_no == "MC-M172-CNTRL-28":
                found_controller = True
                assert scaled_qty == 1.00, f"Expected 28 IO Controller scaled quantity to be 1.00, got {scaled_qty}"

    assert found_3way is True, "3-Way Valve not found"
    assert found_coil is True, "Chilled Water Coil not found"
    assert found_controller is True, "28 IO Controller not found"

def test_din_rail_infrastructure_checks(db_conn):
    """
    Verify that when a blind microprocessor controller (MC-M172-CNTRL-28) is flagged,
    the engine automatically appends the corresponding auxiliary panel brackets:
    FUSH-WDM-1014, TERMB-ENDPLATE-1 & 2, and TERMB-ENDSTOP.
    Verify that for 12 kW capacity, standard 12A/25A disconnect is overridden to 20A.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    mo = mos[0]
    
    found_fush = False
    found_endplate = False
    found_endstop = False
    found_disc = False

    for routing, items in mo["routings"].items():
        for item in items:
            part_no = item["part_number"]
            
            if part_no == "FUSH-WDM-1014":
                found_fush = True
            if part_no in ("TERMB-ENDPLATE-1 & 2", "TERMB-ENDPLATE-1"):
                found_endplate = True
            if part_no == "TERMB-ENDSTOP":
                found_endstop = True
            if part_no == "DISC-TD-NF-600/3-020A_4H":
                found_disc = True

    assert found_fush is True, "Fuse Holder Bracket FUSH-WDM-1014 not found"
    assert found_endplate is True, "Terminal Block Endplate not found"
    assert found_endstop is True, "Terminal Block Endstop TERMB-ENDSTOP not found"
    assert found_disc is True, "20A Non-Fused disconnect DISC-TD-NF-600/3-020A_4H not found"

def test_bom_partitioning(db_conn):
    """
    Verify that the compiled output contains 'mechanical_components' and 'electrical_components'
    and that components route cleanly to their respective blocks.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    mo = mos[0]

    assert "mechanical_components" in mo, "mechanical_components block is missing from MO output!"
    assert "electrical_components" in mo, "electrical_components block is missing from MO output!"

    mech_list = mo["mechanical_components"]
    elec_list = mo["electrical_components"]

    # Verify that at least some mechanical and electrical parts are present
    assert len(mech_list) > 0, "No mechanical components compiled!"
    assert len(elec_list) > 0, "No electrical components compiled!"

    # Verify routing: Coil and Valve are mechanical, Controller and contactor are electrical
    found_coil = False
    found_valve = False
    found_controller = False

    for item in mech_list:
        comp_name = item["component_name"]
        assert item["routing_type"] == "mechanical", f"Expected mechanical routing_type for {comp_name}, got {item['routing_type']}"
        if "Coil" in comp_name:
            found_coil = True
        if "Valve" in comp_name:
            found_valve = True

    for item in elec_list:
        comp_name = item["component_name"]
        part_no = item["part_number"]
        assert item["routing_type"] == "electrical", f"Expected electrical routing_type for {comp_name}, got {item['routing_type']}"
        if part_no == "MC-M172-CNTRL-28":
            found_controller = True

    assert found_coil is True, "Chilled Water Coil not found in mechanical block"
    assert found_valve is True, "3-Way Valve not found in mechanical block"
    assert found_controller is True, "28 IO Controller not found in electrical block"

def test_mechanical_discrepancies_fixed(db_conn):
    """
    Verify that the mechanical discrepancies identified by engineering are fixed:
    1. Supply Fan Motor (BLWBD-EC315-CIB-3-2) routes to Electrical (not mechanical).
    2. Air Filtration Media uses FILT16204M13 instead of FILT25294M8.
    3. 12" Floor Stand w/ Turning Vane (SM_ARL1040-4-TV) is present.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC–012X1–3–00000–EC–00–DFB–1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "base_order_number": "14713"
    }

    mos = compiler.compile(payload)
    mo = mos[0]

    # Verify 1. Supply Fan Motor is in Electrical Components (not Mechanical)
    motor_in_mech = any(item["part_number"] == "BLWBD-EC315-CIB-3-2" for item in mo["mechanical_components"])
    motor_in_elec = any(item["part_number"] == "BLWBD-EC315-CIB-3-2" for item in mo["electrical_components"])
    assert motor_in_mech is False, "Motor carcass should not be in mechanical pass!"
    assert motor_in_elec is True, "Motor carcass should be in electrical components!"

    # Verify 2. Air filter maps to FILT16204M13 (Merv 13) and NOT FILT25294M8
    has_merv_8 = any(item["part_number"] == "FILT25294M8" for item in mo["line_items"])
    has_merv_13 = any(item["part_number"] == "FILT16204M13" for item in mo["line_items"])
    assert has_merv_8 is False, "Legacy MERV 8 filter was compiled!"
    assert has_merv_13 is True, "Required high-capacity MERV 13 filter is missing!"

    # Verify 3. 12" Floor Stand w/ Turning Vane (SM_ARL1040-4-TV) is present
    has_floor_stand = any(item["part_number"] == "SM_ARL1040-4-TV" for item in mo["line_items"])
    assert has_floor_stand is True, "12\" structural floor stand assembly (SM_ARL1040-4-TV) is missing!"

def test_chilled_water_matrix_refactoring(db_conn):
    """
    Verify the decoupled, stateful, and highly precise two-stage BOM generation engine:
    1. Ingestion: parses and tokenizes specifications, including descriptions and electrical specs.
    2. Overrides: sizes disconnect (20A), contactor (9A), and panel infrastructure items.
    3. Batch splitting: 13 units split into sequential batches (4.0, 4.0, 4.0, 1.0).
    """
    from ingestion_service import IngestionService
    ingester = IngestionService(db_conn)
    compiler = BOMCompiler(db_conn)

    # STAGE 1: Ingest and store state
    payload = {
        "job_number": "JN 14713",
        "unit_name": "MCC-012X-3-00HO0-EC-00-DFB-1A",
        "model_string": "MCC-012X-3-00HO0-EC-00-DFB-1A",
        "size": "3.5-Ton / 12 kW",
        "power_supply": "208/3/60",
        "model": "MC_-012__-3",
        "unit_description": "MC1-A Downflow BD (Top Piping w/Dual Cool Option) per MD1111-1-0005",
        "electrical_specs": "208V / 3-Phase / 60Hz | 6.5 FLA | 15 MOP | 5kA SCCR",
        "total_quantity": 13
    }

    job_id = ingester.ingest(payload)
    assert job_id == "14713", f"Expected job ID 14713, got {job_id}"

    # STAGE 2 & 3: Compile and verify
    mos = compiler.compile(job_id, total_quantity=13.0)
    assert len(mos) == 4
    
    # Assert batch-splitting multipliers
    assert mos[0]["batch_quantity"] == 4.0
    assert mos[1]["batch_quantity"] == 4.0
    assert mos[2]["batch_quantity"] == 4.0
    assert mos[3]["batch_quantity"] == 1.0

    mo = mos[0]
    
    # Verify main disconnect sizing (MOP <= 20 and SCCR == 5kA -> 20A non-fused)
    disconnect_part = next((item for item in mo["line_items"] if "Disconnect" in item["component_name"]), None)
    assert disconnect_part is not None, "Disconnect not found!"
    assert disconnect_part["part_number"] == "DISC-TD-NF-600/3-020A_4H", f"Expected 20A disconnect, got {disconnect_part['part_number']}"

    # Verify fan contactor sizing (FLA <= 9A -> 9A contactor)
    contactor_part = next((item for item in mo["line_items"] if "Contactor" in item["component_name"]), None)
    assert contactor_part is not None, "Fan contactor not found!"
    assert contactor_part["part_number"] == "CONT-NR-3P-009A-24V", f"Expected 9A contactor, got {contactor_part['part_number']}"

    # Verify EC Fan carcass and inlet cone
    ec_fan = next((item for item in mo["line_items"] if "EC Fan carcass" in item["component_name"]), None)
    inlet_cone = next((item for item in mo["line_items"] if "Inlet Cone" in item["description"]), None)
    assert ec_fan is not None, "EC Fan carcass is missing!"
    assert inlet_cone is not None, "EC Fan Inlet Cone is missing!"
    assert inlet_cone["part_number"] == "BLWBD-EC315-Q51-31542"

    # Verify Panel Infrastructure standard hooks
    hooks = {
        "TERMB-30A600V": 31.0,
        "TERMB-ENDPLATE-1": 1.0,
        "TERMB-ENDPLATE-2": 1.0,
        "TERMB-ENDSTOP": 8.0,
        "FUSH-WDM-1014": 1.0
    }
    for part, qty in hooks.items():
        hook_item = next((item for item in mo["line_items"] if item["part_number"] == part), None)
        assert hook_item is not None, f"Standard panel hook {part} is missing!"
        assert hook_item["base_quantity"] == qty, f"Expected Qty {qty} for {part}, got {hook_item['base_quantity']}"




