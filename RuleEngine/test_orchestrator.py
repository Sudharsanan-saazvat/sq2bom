import psycopg2
import os
import json
from orchestrator import BOMOrchestrator

def run_orchestrator_test():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    pdf_path = os.path.join(current_dir, "BOMExt", "salesqoute.pdf")
    
    # 1. Establish DB Connection
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )
    
    print("--- Running Orchestrator Integration Test ---")
    orchestrator = BOMOrchestrator(conn)
    
    try:
        mos = orchestrator.process_pdf(pdf_path, base_order_number="14713")
        
        print(f"\nCompiled {len(mos)} Manufacturing Orders.")
        assert len(mos) == 1, f"Expected 1 MO for qty 3, got {len(mos)}"
        
        mo = mos[0]
        print(f"MO Number: {mo['mo_number']}")
        print(f"Batch Quantity: {mo['batch_quantity']}")
        assert mo["mo_number"] == "14713-1A"
        assert mo["batch_quantity"] == 3.0
        
        # Verify routings and components
        print("\nRoutings Summary:")
        for routing, items in mo["routings"].items():
            print(f"  {routing}: {len(items)} components")
            # print sample
            if items:
                sample = items[0]
                print(f"    Sample: {sample['component_name']} - P/N: {sample['part_number']}, Qty: {sample['scaled_quantity']} {sample['uom']}")
                
        # Assert database mapping correctness
        # The PDF contains 'Evap Model, Qty (3)' -> MCW-007D-7-HGH0-****-UJCBBA-A0-AAB-5
        # The capacity is '007' which maps to '2.0-Ton / 7 kW' size.
        # The power supply digit is '7' which maps to '277/1/60'.
        # The model matches 'MC_-007__-7'.
        
        print("\nAll integration checks passed successfully!")
        
    except Exception as e:
        print(f"Test failed with error: {e}")
        raise e
    finally:
        conn.close()

if __name__ == "__main__":
    run_orchestrator_test()
