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

def test_job_14713_validation(db_conn):
    """
    Test Matrix 1: Job 14713 Validation (3.5-Ton Chilled Water Unit)
    - Input String: MCC–012X1–3–00000–EC–00–DFB–1A...
    - Assertions:
      - 13 units split into 4 distinct orders (4.0, 4.0, 4.0, 1.0).
      - 3-Way Valve (VLVCW-VGM3-075-117TA) is present and scaled.
      - 2-Way Valve (VLVCW-VGM2-075-117TA) is completely absent.
      - Zero refrigeration components present.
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
    assert len(mos) == 4
    
    # Check batch quantities
    assert mos[0]["batch_quantity"] == 4.0
    assert mos[1]["batch_quantity"] == 4.0
    assert mos[2]["batch_quantity"] == 4.0
    assert mos[3]["batch_quantity"] == 1.0

    # Excluded keywords
    exclude_keywords = [
        "compressor", "txv", "eev", "receiver", "accumulator", 
        "filter-drier", "filter drier", "sight glass", "solenoid valve", "pressure transducer"
    ]

    for mo in mos:
        found_3way = False
        found_2way = False
        
        for routing, items in mo["routings"].items():
            for item in items:
                comp_name = (item["component_name"] or "").lower()
                part_number = (item["part_number"] or "").lower()
                category = (item["category"] or "").lower()
                description = (item["description"] or "").lower()

                # Verify zero refrigeration
                for kw in exclude_keywords:
                    assert kw not in comp_name, f"Refrigeration leaked: {item['component_name']}"
                    assert kw not in part_number, f"Refrigeration leaked: {item['part_number']}"
                    assert kw not in category, f"Refrigeration leaked: {item['category']}"
                    assert kw not in description, f"Refrigeration leaked: {item['description']}"

                if part_number == "vlvcw-vgm3-075-117ta":
                    found_3way = True
                    # Assert correct quantity scalar multiplication: base * batch_qty
                    expected_qty = float(item["base_quantity"]) * float(mo["batch_quantity"])
                    assert item["scaled_quantity"] == expected_qty
                    
                if part_number == "vlvcw-vgm2-075-117ta":
                    found_2way = True

        assert found_3way is True, "3-Way Valve (VLVCW-VGM3-075-117TA) was not found."
        assert found_2way is False, "2-Way Valve (VLVCW-VGM2-075-117TA) was leaked!"

def test_job_14913_validation(db_conn):
    """
    Test Matrix 2: Job 14913 Validation (5.0-Ton Upflow Unit)
    - Input String: MCC–018R–4–0000––0JC0CA–AA–AAD–0...
    - Assertions:
      - Outputs exactly 1 Manufacturing Order (quantity = 1).
      - 2-Way Valve (VLVCW-VGM2-075-117TA) is included.
      - 3-Way Valve is absent.
      - 4" Floor Stand (SM_ARL1040-1A) is present and marked as "Shipped Loose".
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC–018R–4–0000––0JC0CA–AA–AAD–0",
        "size": "5.0-Ton / 18 kW",
        "power_supply": "460/3/60",
        "model": "MC_-018__-4",
        "base_order_number": "14913"
    }

    mos = compiler.compile(payload)
    assert len(mos) == 1
    mo = mos[0]

    found_2way = False
    found_3way = False
    found_floor_stand = False

    for routing, items in mo["routings"].items():
        for item in items:
            part_number = (item["part_number"] or "").lower()
            comp_name = (item["component_name"] or "")
            
            if part_number == "vlvcw-vgm2-075-117ta":
                found_2way = True
            if part_number == "vlvcw-vgm3-075-117ta":
                found_3way = True
            if item["part_number"] == "SM_ARL1040-1A":
                found_floor_stand = True
                assert item["comment"] == "Shipped Loose"

    assert found_2way is True, "2-Way Valve (VLVCW-VGM2-075-117TA) was not found."
    assert found_3way is False, "3-Way Valve was leaked!"
    assert found_floor_stand is True, "4\" Floor Stand (SM_ARL1040-1A) was not found."

def test_job_14905_validation(db_conn):
    """
    Test Matrix 3: Job 14905 Validation (10.0-Ton Unit)
    - Input String: MCC–035R–3–0000––0FC0C0–BA–AAD–0...
    - Assertions:
      - MC-HMIST6400-DISPLAY (7" Touchscreen Display) is included.
      - Standard graphic display (MC-M171-DISPLAY for 'Display (Standard)') is absent.
      - Zero floor stands generated.
    """
    compiler = BOMCompiler(db_conn)
    payload = {
        "total_quantity": 1,
        "model_string": "MCC–035R–3–0000––0FC0C0–BA–AAD–0",
        "size": "10.0-Ton / 35 kW",
        "power_supply": "208/3/60",
        "model": "MC_-035__-3",
        "base_order_number": "14905"
    }

    mos = compiler.compile(payload)
    assert len(mos) == 1
    mo = mos[0]

    found_touchscreen = False
    found_standard_display = False
    floor_stand_count = 0

    for routing, items in mo["routings"].items():
        for item in items:
            part_number = (item["part_number"] or "")
            comp_name = (item["component_name"] or "").lower()
            category = (item["category"] or "").lower()

            if part_number == "MC-HMIST6400-DISPLAY":
                found_touchscreen = True
            if part_number == "MC-M171-DISPLAY" and "standard" in comp_name:
                found_standard_display = True

            if "floor stand" in comp_name or category == "floor stands":
                floor_stand_count += 1

    assert found_touchscreen is True, "7\" Touchscreen Display (MC-HMIST6400-DISPLAY) was not found."
    assert found_standard_display is False, "Standard Graphic Display was leaked!"
    assert floor_stand_count == 0, f"Floor stands were leaked! Count: {floor_stand_count}"
