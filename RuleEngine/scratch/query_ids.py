import psycopg2

def main():
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )
    cur = conn.cursor()
    cur.execute("""
        SELECT bp.id as pattern_id, bc.id as config_id, c.component_name 
        FROM bom_patterns bp 
        JOIN bom_configs bc ON bp.bom_config_id = bc.id 
        JOIN components c ON bc.component_id = c.id 
        WHERE bp.unit_family_id = '00e650d8-7c15-4a64-9e50-c6a0de287b18' 
          AND c.component_name = '12" Floor Stand w/ Turning Vane';
    """)
    row = cur.fetchone()
    if row:
        print(f"pattern_id: {row[0]}")
        print(f"config_id: {row[1]}")
    conn.close()

if __name__ == "__main__":
    main()
