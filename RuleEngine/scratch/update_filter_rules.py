import psycopg2
import json

def main():
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )
    cur = conn.cursor()
    
    # 1. Update Merv 13 (Downflow) to match "D"
    pred_13 = {
        "field": "filter_box",
        "value": "D",
        "operator": "CONTAINS"
    }
    cur.execute("""
        UPDATE public.bom_configs 
        SET rule_predicate_json = %s
        WHERE id = '9eccccb7-8f57-41bc-94d8-1a2f2b0467d4';
    """, (json.dumps(pred_13),))
    print(f"Merv 13 updated: {cur.rowcount}")

    # 2. Update Merv 8 (Downflow) to not match
    pred_8 = {
        "field": "filter_box",
        "value": "NOT_MATCH_Merv 8 (Downflow)",
        "operator": "CONTAINS"
    }
    cur.execute("""
        UPDATE public.bom_configs 
        SET rule_predicate_json = %s
        WHERE id = '0f185f8e-81d5-47df-8e1a-6ee67a4f5672';
    """, (json.dumps(pred_8),))
    print(f"Merv 8 updated: {cur.rowcount}")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    main()
