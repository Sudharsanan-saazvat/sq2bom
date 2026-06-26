import re
from line_classifier import classify_line
from column_detector import words_to_lines

def extract_metadata(page_number: int, 
                     raw_text: str,
                     words_with_positions: list[dict] = None) -> dict:
    
    # Define role mapping dict
    detected_metadata = {
        "job_number": None,
        "unit_tag": None,
        "date": None,
        "model_number": None,
        "revision": None,
        "page_label": None,
        "persons": [],
        "organizations": [],
        "other_metadata": []
    }
    
    header_fields_found = 0
    header_cutoff = 0.0
    
    # Compatibility flat fields
    compat_fields = {
        "job_number": None,
        "unit_tag": None,
        "date": None,
        "revision": None,
        "page_label": None,
        "project_name": None,
        "rep": None,
        "engineer": None,
        "contractor": None
    }

    if words_with_positions:
        header_cutoff = max(w["top"] for w in words_with_positions) * 0.20
        header_words = [w for w in words_with_positions if w["top"] <= header_cutoff]
        header_lines = words_to_lines(header_words)
        
        role_values = {
            "job_number": [],
            "unit_tag": [],
            "date": [],
            "model_number": [],
            "revision": [],
            "page_label": [],
            "persons": [],
            "organizations": [],
            "other_metadata": []
        }
        
        all_found_fields = []
        
        for idx, line in enumerate(header_lines):
            result = classify_line(
                line=line,
                next_lines=header_lines[idx+1:idx+4],
                prev_lines=header_lines[max(0, idx-3):idx],
                line_index=idx,
                total_lines=len(header_lines)
            )
            
            if result["type"] == "field":
                header_fields_found += 1
                label = result["label"]
                value = result["value"]
                all_found_fields.append({"label": label, "value": value})
                
                # Role detection by value pattern
                val_strip = value.strip()
                
                # 1. Job Number
                if re.search(r"^[A-Z]{1,3}\s*\d{4,6}$", val_strip):
                    role_values["job_number"].append(val_strip)
                # 2. Unit Tag
                elif re.search(r"^[A-Z]{2,6}-[\d\-,\s]+$", val_strip) or re.search(r"[A-Z]{2,6}-[\d\-,\s]+", val_strip):
                    role_values["unit_tag"].append(val_strip)
                # 3. Date
                elif (re.search(r"\d{1,2}[-/]\w{2,3}[-/]\d{2,4}", val_strip) or 
                      re.search(r"\d{1,2}/\d{1,2}/\d{2,4}", val_strip) or 
                      re.search(r"^[A-Z][a-z]{2}-\d{2,4}$", val_strip)):
                    role_values["date"].append(val_strip)
                # 4. Model Number
                elif re.search(r"^[A-Z]{2,5}-\d{3,}[A-Z\-\d\*]+$", val_strip) or re.search(r"[A-Z]{2,5}-\d{3,}[A-Z\-\d\*]+", val_strip):
                    role_values["model_number"].append(val_strip)
                # 5. Revision
                elif re.search(r"^[Rr]ev\s+[A-Z0-9]+$", val_strip) or re.search(r"\d+/\d+/\d+\s+[Rr]ev\s+\w+", val_strip) or re.search(r"[Rr]ev\s+[A-Z0-9]+", val_strip):
                    role_values["revision"].append(val_strip)
                # 6. Page Label
                elif re.search(r"^\d+\s+of\s+\d+$", val_strip):
                    role_values["page_label"].append(val_strip)
                # 7. Person
                elif re.match(r"^[A-Z][a-z]+(\s+[A-Z][a-z]*)+$", val_strip):
                    role_values["persons"].append(val_strip)
                # 8. Company / Organization
                elif (not re.match(r"^[A-Z][a-z]+(\s+[A-Z][a-z]*)+$", val_strip) and 
                      1 <= len(val_strip.split()) <= 4 and 
                      all(w[0].isupper() for w in val_strip.split() if w) and 
                      not any(c.isdigit() for c in val_strip)):
                    role_values["organizations"].append(val_strip)
                # 9. Other
                else:
                    role_values["other_metadata"].append({"label": label, "value": value})
                    
        # Populate detected_metadata
        for role in ["job_number", "unit_tag", "date", "model_number", "revision", "page_label"]:
            vals = role_values[role]
            if not vals:
                detected_metadata[role] = None
            elif len(vals) == 1:
                detected_metadata[role] = vals[0]
            else:
                detected_metadata[role] = vals
                
        detected_metadata["persons"] = role_values["persons"]
        detected_metadata["organizations"] = role_values["organizations"]
        detected_metadata["other_metadata"] = role_values["other_metadata"]
        
        # Populate compatibility fields
        for role in ["job_number", "unit_tag", "date", "revision", "page_label"]:
            val = detected_metadata[role]
            if isinstance(val, list) and val:
                compat_fields[role] = val[0]
            else:
                compat_fields[role] = val
                
        # Label-based checks for other flat fields
        for item in all_found_fields:
            lbl = item["label"].lower()
            val = item["value"]
            if "rep" in lbl:
                compat_fields["rep"] = val
            elif "engineer" in lbl:
                compat_fields["engineer"] = val
            elif "contractor" in lbl:
                compat_fields["contractor"] = val
            elif "project" in lbl:
                compat_fields["project_name"] = val
                
    else:
        # Fallback to the old label-based logic if no word positions are provided
        job_match = re.search(r"\bJN\s+(\d+)\b", raw_text, re.IGNORECASE)
        if job_match:
            compat_fields["job_number"] = f"JN {job_match.group(1)}"
            
        for line in raw_text.split('\n'):
            if "rev" in line.lower():
                match = re.search(r"(\d{1,2}/\d{1,2}/\d{2,4}\s+)?Rev\s+[A-Za-z0-9]+", line, re.IGNORECASE)
                if match:
                    compat_fields["revision"] = match.group(0).strip()
                    break
                    
        page_match = re.search(r"(\d+\s+of\s+\d+)", raw_text, re.IGNORECASE)
        if page_match:
            compat_fields["page_label"] = page_match.group(1).strip()
            
        text_lower = raw_text.lower()
        is_front = ("submittal data sheet" in text_lower and ("1 of 2" in text_lower or "page 1" in text_lower)) or "sales quote" in text_lower
        
        labels = ["unit tag", "project", "rep", "engineer", "contractor", "date"]
        extracted_fields = {}
        for line in raw_text.split('\n'):
            for label in labels:
                pattern = r"\b" + re.escape(label) + r"\b"
                match = re.search(pattern, line, re.IGNORECASE)
                if match:
                    val = line[match.end():].strip()
                    val = re.sub(r"^[:\-\s\u2014]+", "", val).strip()
                    if val:
                        extracted_fields[label] = val
                        
        if is_front:
            compat_fields["project_name"] = extracted_fields.get("project")
            compat_fields["rep"] = extracted_fields.get("rep")
            compat_fields["engineer"] = extracted_fields.get("engineer")
            compat_fields["contractor"] = extracted_fields.get("contractor")
            
        compat_fields["date"] = extracted_fields.get("date")
        compat_fields["unit_tag"] = extracted_fields.get("unit tag")
        
        # Sync to detected_metadata
        for key in ["job_number", "unit_tag", "date", "revision", "page_label"]:
            detected_metadata[key] = compat_fields[key]
            
        if compat_fields["rep"]:
            detected_metadata["persons"].append(compat_fields["rep"])
        if compat_fields["engineer"]:
            detected_metadata["organizations"].append(compat_fields["engineer"])
        if compat_fields["contractor"]:
            detected_metadata["organizations"].append(compat_fields["contractor"])

    # Combine into single dict return
    return {
        "page_number": page_number,
        "detected_metadata": detected_metadata,
        "header_fields_found": header_fields_found,
        "header_zone_cutoff_y": header_cutoff,
        **compat_fields
    }
