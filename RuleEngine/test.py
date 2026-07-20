import pandas as pd
import re

def flatten_electrical_data(file_path: str):
    xls = pd.ExcelFile(file_path)
    flattened_records = []

    # =====================================================================
    # 1. PARSE COMPRESSORS SHEET
    # =====================================================================
    df_comp = pd.read_excel(xls, sheet_name='Compressors')
    # Row 0 contains headings, standard values start from Row 1
    for idx, row in df_comp.iterrows():
        if idx == 0 or pd.isna(row['Unnamed: 1']) or str(row['Unnamed: 1']).startswith('---'):
            continue
        desc = str(row['Unnamed: 1'])
        # Tokenize: ZP16K5E-PFV-130_1.3-Ton_208/1/60_10.0 RLA...
        tokens = desc.split('_')
        model = tokens[0] if len(tokens) > 0 else "Unknown"
        vol_phase = tokens[2] if len(tokens) > 2 else "208/1/60"
        
        volt = vol_phase.split('/')[0]
        phase = int(vol_phase.split('/')[1]) if '/' in vol_phase else 1
        
        flattened_records.append({
            "category_group": "Compressors",
            "description_raw": desc,
            "model_identifier": model,
            "voltage_target": volt,
            "phase_target": phase,
            "mop_fla_min": 0.0,
            "mop_fla_max": 999.9,
            "misys_part_number": str(row['Unnamed: 7']), # Contactor Size Column
            "misys_description": "Compressor Motor Switching Contactor",
            "accompanying_part_number": str(row['Unnamed: 6']) # Compressor Plug Column
        })

    # =====================================================================
    # 2. PARSE SUPPLY & CONDENSER FAN CONTACTORS
    # =====================================================================
    for sheet in ['Supply Fan Contactor', 'Condenser Fan Contactor']:
        df_fan = pd.read_excel(xls, sheet_name=sheet)
        for idx, row in df_fan.iterrows():
            if idx == 0 or pd.isna(row['1-PHASE SUPPLY FAN COMPONENTS']):
                continue
            range_str = str(row['1-PHASE SUPPLY FAN COMPONENTS'])
            
            # Numeric range extraction logic: e.g. "≤ 9A" or "9A < FLA ≤ 12A"
            min_val, max_val = 0.0, 999.9
            nums = [float(x) for x in re.findall(r'\d+', range_str)]
            if '≤' in range_str or '<=' in range_str or range_str.startswith('≤'):
                max_val = nums[0] if nums else 9.0
            elif '<' in range_str:
                if len(nums) >= 2:
                    min_val, max_val = nums[0], nums[1]

            flattened_records.append({
                "category_group": sheet,
                "description_raw": range_str,
                "model_identifier": "1-PHASE-FAN",
                "voltage_target": "ANY",
                "phase_target": 1,
                "mop_fla_min": min_val,
                "mop_fla_max": max_val,
                "misys_part_number": str(row['Unnamed: 2']), # Contactor component part
                "misys_description": f"{sheet} Component Hardware Switch",
                "accompanying_part_number": str(row['Unnamed: 1']) # Associated Fuse size label
            })

    # =====================================================================
    # 3. PARSE DISCONNECTS SHEET
    # =====================================================================
    df_disc = pd.read_excel(xls, sheet_name='Disconnect')
    for idx, row in df_disc.iterrows():
        if idx in [0, 1] or pd.isna(row['SINGLE PHASE AND THREE PHASE']):
            continue
        range_str = str(row['SINGLE PHASE AND THREE PHASE'])
        nums = [float(x) for x in re.findall(r'\d+', range_str)]
        
        min_val, max_val = 0.0, 999.9
        if '≤' in range_str or '<=' in range_str:
            max_val = nums[0] if nums else 20.0
        elif '<' in range_str and len(nums) >= 2:
            min_val, max_val = nums[0], nums[1]

        flattened_records.append({
            "category_group": "Disconnect",
            "description_raw": range_str,
            "model_identifier": "MAIN-DISC",
            "voltage_target": "ANY",
            "phase_target": 0, # Covers single & three phase blocks safely
            "mop_fla_min": min_val,
            "mop_fla_max": max_val,
            "misys_part_number": str(row['Unnamed: 1']), # Disconnect Part Number
            "misys_description": "Main Through-Door Fused/Non-Fused Safety Disconnect Unit",
            "accompanying_part_number": None
        })

    # =====================================================================
    # 4. PARSE HUMIDIFIERS SHEET
    # =====================================================================
    df_hum = pd.read_excel(xls, sheet_name='Humidifier')
    for idx, row in df_hum.iterrows():
        if idx in [0, 1] or pd.isna(row['Unnamed: 1']):
            continue
        
        flattened_records.append({
            "category_group": "Humidifier",
            "description_raw": f"Humidifier Model {row['Unnamed: 1']}",
            "model_identifier": str(row['Unnamed: 1']),
            "voltage_target": str(row['Unnamed: 3']),
            "phase_target": 1,
            "mop_fla_min": 0.0,
            "mop_fla_max": float(row['Unnamed: 4']) if not pd.isna(row['Unnamed: 4']) else 0.0,
            "capacity_lb_hr": float(row['Unnamed: 2']) if not pd.isna(row['Unnamed: 2']) else 0.0,
            "misys_part_number": str(row['Unnamed: 7']), # Contactor target
            "misys_description": f"Humidifier Power Module Pack",
            "accompanying_part_number": str(row['Unnamed: 5']) # Fuse limit value
        })

    return pd.DataFrame(flattened_records)

# Execute flattening transformation pipeline
df_flattened_matrix = flatten_electrical_data('Electrical Data.xlsx')
print(f"📊 Matrix Flattening complete! Generated {len(df_flattened_matrix)} clean rows.")