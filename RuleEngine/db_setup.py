import psycopg2
import re

def setup_db():
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="postgres",
        password="Saazvat@123",
        database="masterbom"
    )
    cur = conn.cursor()
    try:
        # 1. Create nomenclature_positions table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS nomenclature_positions (
                digit_start INT NOT NULL,
                char_length INT NOT NULL,
                field_key VARCHAR(100) PRIMARY KEY
            );
        """)
        print("Table 'nomenclature_positions' created or already exists.")

        # Seed nomenclature_positions for the clean (dash-free) sequence
        positions = [
            (1, 2, "cabinet_style"),
            (3, 1, "cooling_config"),
            (4, 3, "nominal_capacity_kw"),
            (7, 2, "cooling_valve"),
            (9, 1, "digit_8_power"),
            (12, 99, "option_package"),
            (12, 99, "filter_box"),
            (10, 2, "heat_type"),
            (12, 1, "humidifier"),
            (13, 1, "economizer")
        ]
        for start, length, key in positions:
            cur.execute("""
                INSERT INTO nomenclature_positions (digit_start, char_length, field_key)
                VALUES (%s, %s, %s)
                ON CONFLICT (field_key) DO UPDATE 
                SET digit_start = EXCLUDED.digit_start, char_length = EXCLUDED.char_length;
            """, (start, length, key))
        print("nomenclature_positions table seeded successfully.")
        
        # 2. Add rule_predicate_json column to bom_configs
        cur.execute("""
            ALTER TABLE bom_configs 
            ADD COLUMN IF NOT EXISTS rule_predicate_json JSONB;
        """)
        
        # 3. Add is_base_feature column to bom_configs
        cur.execute("""
            ALTER TABLE bom_configs 
            ADD COLUMN IF NOT EXISTS is_base_feature BOOLEAN DEFAULT FALSE;
        """)

        # Reset all configuration predicates and is_base_feature flag
        cur.execute("UPDATE bom_configs SET rule_predicate_json = NULL, is_base_feature = FALSE;")

        # 4. Set is_base_feature to True for base/essential categories
        cur.execute("""
            UPDATE bom_configs bc
            SET is_base_feature = TRUE
            FROM components c, categories cat
            WHERE bc.component_id = c.id
              AND c.category_id = cat.id
              AND cat.name IN (
                  'Air-Handling', 
                  'Main Power (5 kA, Standard)', 
                  'Main Power (65 kA, Fused)', 
                  'Controls (Schneider Electric)', 
                  'Vibration Isolation',
                  'Evaporator'
              );
        """)
        print("Base features marked as is_base_feature = True.")

        # 5. Seed chilled water coil and valve rules (require cooling_config == C)
        chilled_water_predicate = '{"field": "cooling_config", "operator": "EQUALS", "value": "C"}'
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = %s::jsonb
            FROM components c, categories cat
            WHERE bc.component_id = c.id
              AND c.category_id = cat.id
              AND (
                  cat.name IN ('Chilled Water', 'Chilled Water/Dual Cool/Free Cool)')
                  OR c.component_name IN ('Chilled Water Coil', 'Supply/Return Line Size (in. OD)')
              );
        """, (chilled_water_predicate,))
        
        # Seed 3-Way Valve (only include if cooling_valve contains 'X')
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "cooling_valve", "operator": "CONTAINS", "value": "X"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id AND c.component_name = '3-Way Valve';
        """)

        # Seed 2-Way Valve (only include if cooling_valve contains 'R')
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "cooling_valve", "operator": "CONTAINS", "value": "R"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id AND c.component_name = '2-Way Valve';
        """)
        print("Chilled Water and Valve rules seeded.")

        # 6. Seed refrigeration component rules (require cooling_config != C)
        refrig_predicate = '{"field": "cooling_config", "operator": "NOT_CONTAINS", "value": "C"}'
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = %s::jsonb
            FROM components c, categories cat
            WHERE bc.component_id = c.id
              AND c.category_id = cat.id
              AND (
                  cat.name IN (
                      'Compressor (Digital)', 
                      'Compressor (Fixed Speed)', 
                      'Compressor (Two-Speed)',
                      'Thermal Expansion Valve (R454B)', 
                      'Electronic Expansion Valve (EEV)',
                      'Receiver',
                      'Suction Line Accumulator'
                  )
                  OR c.component_name IN (
                      'Evaporator Coil', 'Filter-Drier', 'Liquid Line Size', 
                      'Sight Glass', 'Suction Line Size', 'Thermal Expansion Valve', 
                      'Thermal Expansion Valve(R410A)'
                  )
              );
        """, (refrig_predicate,))
        print("Refrigeration exclusion rules seeded.")

        # 7. Seed filter matching rules (using CONTAINS to handle shifting clean sequence)
        # Merv 8 (Downflow) -> filter_box contains D
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "filter_box", "operator": "CONTAINS", "value": "D"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id
              AND c.component_name = 'Merv 8 (Downflow)';
        """)
        # Merv 8 -> filter_box contains AAD (since 14913 contains AAD, and 14713 contains D)
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "filter_box", "operator": "CONTAINS", "value": "AAD"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id
              AND c.component_name = 'Merv 8';
        """)
        # Other filter configs -> set to unique dummy values to avoid over-inclusion
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = jsonb_build_object('field', 'filter_box', 'operator', 'CONTAINS', 'value', 'NOT_MATCH_' || c.component_name)
            FROM components c, categories cat
            WHERE bc.component_id = c.id
              AND c.category_id = cat.id
              AND cat.name = 'Filters'
              AND bc.rule_predicate_json IS NULL;
        """)
        print("Filter selection rules seeded.")

        # 8. Seed floor stand rules to keep them mutually exclusive
        # 4" Floor Stand matches if option_package contains "JC"
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "option_package", "operator": "CONTAINS", "value": "JC"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id AND c.component_name = '4" Floor Stand';
        """)
        # Other floor stands -> default to dummy value so they are not included
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = jsonb_build_object('field', 'option_package', 'operator', 'CONTAINS', 'value', 'DUMMY_' || c.component_name)
            FROM components c, categories cat
            WHERE bc.component_id = c.id
              AND c.category_id = cat.id
              AND cat.name = 'Floor Stands'
              AND bc.rule_predicate_json IS NULL;
        """)
        print("Floor stand selection rules seeded.")

        # 9. Seed Display rules
        # 7" Touch Screen Display -> option_package contains 'FC'
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "option_package", "operator": "CONTAINS", "value": "FC"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id AND c.component_name = '7" Touch Screen Display';
        """)
        # Display (Standard) -> option_package NOT contains 'FC'
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "option_package", "operator": "NOT_CONTAINS", "value": "FC"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id AND c.component_name = 'Display (Standard)';
        """)
        print("Display selection rules seeded.")

        # 10. Seed 28 I/O and 42 I/O Controller rules
        # 28 IO Controller -> option_package NOT contains 'FC'
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "option_package", "operator": "NOT_CONTAINS", "value": "FC"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id AND c.component_name = '28 IO Controller';
        """)
        # 42 IO Controller -> option_package contains 'FC'
        cur.execute("""
            UPDATE bom_configs bc
            SET rule_predicate_json = '{"field": "option_package", "operator": "CONTAINS", "value": "FC"}'::jsonb
            FROM components c
            WHERE bc.component_id = c.id AND c.component_name = '42 IO Controller';
        """)
        print("28 I/O vs 42 I/O Controller rules seeded.")

        # 11. Override: Force is_base_feature = FALSE for any row with a predicate
        cur.execute("""
            UPDATE bom_configs
            SET is_base_feature = FALSE
            WHERE rule_predicate_json IS NOT NULL;
        """)
        print("Base feature flag overridden to FALSE for all conditional items.")

        # 12. Fix linkage for Floor Stand and Touch Screen Display in bom_patterns
        cur.execute("""
            UPDATE bom_patterns bp
            SET misys_part_number_id = 'dd715fb2-9fca-4eea-bb0a-3fe3215399ad'
            FROM bom_configs bc, components c, unit_families uf, sizes s, models m, power_supplies ps
            WHERE bp.bom_config_id = bc.id
              AND bc.component_id = c.id
              AND c.component_name = '4" Floor Stand'
              AND bp.unit_family_id = uf.id
              AND uf.size_id = s.id AND s.name = '5.0-Ton / 18 kW'
              AND uf.model_id = m.id AND m.name = 'MC_-018__-4'
              AND uf.power_supply_id = ps.id AND ps.name = '460/3/60';
        """)

        cur.execute("""
            UPDATE bom_patterns bp
            SET misys_part_number_id = 'f7ca3308-b4a0-4a05-bf17-c3331d849b61'
            FROM bom_configs bc, components c, unit_families uf, sizes s, models m, power_supplies ps
            WHERE bp.bom_config_id = bc.id
              AND bc.component_id = c.id
              AND c.component_name = '7" Touch Screen Display'
              AND bp.unit_family_id = uf.id
              AND uf.size_id = s.id AND s.name = '10.0-Ton / 35 kW'
              AND uf.model_id = m.id AND m.name = 'MC_-035__-3'
              AND uf.power_supply_id = ps.id AND ps.name = '208/3/60';
        """)
        print("Floor stands and touchscreen displays patterns linked in database.")

        conn.commit()
        print("Database setup complete.")
    except Exception as e:
        conn.rollback()
        print(f"Error setting up database: {e}")
        raise e
    finally:
        conn.close()

if __name__ == "__main__":
    setup_db()
