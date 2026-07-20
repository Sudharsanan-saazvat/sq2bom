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
    
    uf_id = "00e650d8-7c15-4a64-9e50-c6a0de287b18" # MC_-012__-3
    
    # 1. Update Chilled Water Coil to COLW3-1002
    cur.execute("""
        UPDATE public.bom_patterns bp
        SET misys_part_number_id = (SELECT id FROM public.misys_part_numbers WHERE name = 'COLW3-1002')
        WHERE bp.unit_family_id = %s
          AND bp.bom_config_id IN (
              SELECT bc.id FROM public.bom_configs bc 
              JOIN public.components c ON bc.component_id = c.id 
              WHERE c.component_name = 'Chilled Water Coil'
          );
    """, (uf_id,))
    print(f"Updated Coil mappings: {cur.rowcount}")

    # 2. Update Contactors to CONT-NR-3P-009A-24V
    cur.execute("""
        UPDATE public.bom_patterns bp
        SET misys_part_number_id = (SELECT id FROM public.misys_part_numbers WHERE name = 'CONT-NR-3P-009A-24V')
        WHERE bp.unit_family_id = %s
          AND bp.bom_config_id IN (
              SELECT bc.id FROM public.bom_configs bc 
              JOIN public.components c ON bc.component_id = c.id 
              WHERE c.component_name ILIKE '%%contactor%%'
          );
    """, (uf_id,))
    print(f"Updated Contactor mappings: {cur.rowcount}")

    # 3. Update Fuses to FUS-TD-LP-CC-5
    cur.execute("""
        UPDATE public.bom_patterns bp
        SET misys_part_number_id = (SELECT id FROM public.misys_part_numbers WHERE name = 'FUS-TD-LP-CC-5')
        WHERE bp.unit_family_id = %s
          AND bp.bom_config_id IN (
              SELECT bc.id FROM public.bom_configs bc 
              JOIN public.components c ON bc.component_id = c.id 
              WHERE c.component_name ILIKE 'Class CC Fuse %%' AND c.component_name NOT ILIKE '%%block%%'
          );
    """, (uf_id,))
    print(f"Updated Fuse mappings: {cur.rowcount}")

    # 4. Update Filters to FILT16204M13
    cur.execute("""
        UPDATE public.bom_patterns bp
        SET misys_part_number_id = (SELECT id FROM public.misys_part_numbers WHERE name = 'FILT16204M13')
        WHERE bp.unit_family_id = %s
          AND bp.bom_config_id IN (
              SELECT bc.id FROM public.bom_configs bc 
              JOIN public.components c ON bc.component_id = c.id 
              WHERE c.component_name ILIKE 'Merv 13%%'
          );
    """, (uf_id,))
    print(f"Updated Filter mappings: {cur.rowcount}")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    main()
