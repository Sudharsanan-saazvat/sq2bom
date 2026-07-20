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
    
    # 1. Alter table to add routing_type
    cur.execute("""
        ALTER TABLE public.routings 
        ADD COLUMN IF NOT EXISTS routing_type VARCHAR(50);
    """)
    print("Column routing_type added if not exists.")
    
    # 2. Update electrical departments
    electrical_deps = [
        "Electical", "Electical/Panel", "Panel", 
        "Panel Shop", "Wiring", "Wiring/Cleanup", "Wiring/Panel"
    ]
    cur.execute("""
        UPDATE public.routings
        SET routing_type = 'electrical'
        WHERE name IN %s;
    """, (tuple(electrical_deps),))
    print(f"Updated electrical departments: {cur.rowcount}")

    # 3. Update mechanical departments
    mechanical_deps = [
        "Assembly", "Cleanup", "Each", "Piping", 
        "Piping or Cleanup", "Sheet Metal"
    ]
    cur.execute("""
        UPDATE public.routings
        SET routing_type = 'mechanical'
        WHERE name IN %s;
    """, (tuple(mechanical_deps),))
    print(f"Updated mechanical departments: {cur.rowcount}")

    # 4. Fallback for any other departments
    cur.execute("""
        UPDATE public.routings
        SET routing_type = 'mechanical'
        WHERE routing_type IS NULL;
    """)
    print(f"Updated remaining null departments: {cur.rowcount}")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    main()
