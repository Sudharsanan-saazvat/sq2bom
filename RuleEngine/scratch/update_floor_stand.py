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
    
    # 1. Update 12" Floor Stand w/ Turning Vane predicate to match "EC"
    pred_12_tv = {
        "field": "option_package",
        "value": "EC",
        "operator": "CONTAINS"
    }
    cur.execute("""
        UPDATE public.bom_configs 
        SET rule_predicate_json = %s
        WHERE id = 'fe218bbf-4e98-4e94-80fc-89812e4003e8';
    """, (json.dumps(pred_12_tv),))
    print(f"BOM Config updated: {cur.rowcount}")

    # 2. Update BOM Pattern to link to SM_ARL1040-4-TV
    cur.execute("""
        UPDATE public.bom_patterns 
        SET misys_part_number_id = (SELECT id FROM public.misys_part_numbers WHERE name = 'SM_ARL1040-4-TV')
        WHERE id = '5297f964-7c0c-4e20-9cf9-b743256cf55c';
    """)
    print(f"BOM Pattern updated: {cur.rowcount}")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    main()
