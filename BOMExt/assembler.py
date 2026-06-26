def assemble_final_record(metadata_list: list[dict],
                          merged_sections: dict,
                          classifications: dict = None,
                          pages_processed: int = 0) -> dict:
    
    # Handle legacy 3-argument call: assemble_final_record(metadata_list, merged_sections, pages_processed)
    # If the third argument is an int, it means classifications was omitted and pages_processed was passed there
    if isinstance(classifications, int):
        pages_processed = classifications
        classifications = None

    # STEP 1 — Consolidate metadata across pages
    metadata = {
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
    
    role_values = {
        "job_number": [],
        "unit_tag": [],
        "date": [],
        "model_number": [],
        "revision": [],
        "page_label": [],
        "persons": [],
        "organizations": [],
        "other_metadata": {}
    }
    
    compat_values = {
        "project_name": [],
        "rep": [],
        "engineer": [],
        "contractor": []
    }
    
    sorted_meta = sorted(metadata_list, key=lambda x: x["page_number"])
    for item in sorted_meta:
        pn = item["page_number"]
        det = item.get("detected_metadata") or {}
        
        for role in ["job_number", "unit_tag", "date", "model_number", "revision", "page_label"]:
            val = det.get(role) or item.get(role)
            if val is not None:
                if isinstance(val, list):
                    for v in val:
                        role_values[role].append((pn, v))
                else:
                    role_values[role].append((pn, val))
                
        for val in (det.get("persons") or item.get("persons", [])):
            if val not in role_values["persons"]:
                role_values["persons"].append(val)
                
        for val in (det.get("organizations") or item.get("organizations", [])):
            if val not in role_values["organizations"]:
                role_values["organizations"].append(val)
                
        other_list = det.get("other_metadata") or item.get("other_metadata", [])
        for entry in other_list:
            lbl = entry["label"]
            val = entry["value"]
            norm_lbl = lbl.lower().strip()
            if norm_lbl not in role_values["other_metadata"]:
                role_values["other_metadata"][norm_lbl] = {"label": lbl, "value": val}
                
        for cf in ["project_name", "rep", "engineer", "contractor"]:
            val = item.get(cf)
            if val is not None:
                compat_values[cf].append((pn, val))
                
    metadata_conflicts = []
    for role in ["job_number", "unit_tag", "date", "model_number", "revision", "page_label"]:
        vals = role_values[role]
        if vals:
            metadata[role] = vals[0][1]
            unique_vals = set(v[1] for v in vals)
            if len(unique_vals) > 1:
                metadata_conflicts.append({
                    "field": role,
                    "values": [{"page": v[0], "value": v[1]} for v in vals]
                })
                
    metadata["persons"] = role_values["persons"]
    metadata["organizations"] = role_values["organizations"]
    metadata["other_metadata"] = list(role_values["other_metadata"].values())
    
    # Compatibility flat fields
    compat_fields = {
        "project_name": None,
        "rep": None,
        "engineer": None,
        "contractor": None
    }
    for cf in ["project_name", "rep", "engineer", "contractor"]:
        vals = compat_values[cf]
        if vals:
            compat_fields[cf] = vals[0][1]
        else:
            for entry in metadata["other_metadata"]:
                lbl = entry["label"].lower()
                val = entry["value"]
                if cf == "project_name" and "project" in lbl:
                    compat_fields["project_name"] = val
                elif cf == "rep" and "rep" in lbl:
                    compat_fields["rep"] = val
                elif cf == "engineer" and "engineer" in lbl:
                    compat_fields["engineer"] = val
                elif cf == "contractor" and "contractor" in lbl:
                    compat_fields["contractor"] = val
                    
    if not compat_fields["rep"] and metadata["persons"]:
        compat_fields["rep"] = metadata["persons"][0]
    if not compat_fields["engineer"] and metadata["organizations"]:
        compat_fields["engineer"] = metadata["organizations"][0]
    if not compat_fields["contractor"] and len(metadata["organizations"]) > 1:
        compat_fields["contractor"] = metadata["organizations"][1]
        
    for k, v in compat_fields.items():
        metadata[k] = v

    # STEP 2 — Build document_profile dynamically
    document_profile = {
        "total_pages": pages_processed,
        "page_classes": {},
        "extractable_pages": [],
        "skipped_pages": []
    }
    if classifications:
        total_pages = len(classifications)
        page_classes = {}
        extractable_pages = []
        skipped_pages = []
        for pn_str, info in classifications.items():
            pn = int(pn_str)
            p_class = info.get("page_class") or info.get("page_type") or "other"
            if p_class not in page_classes:
                page_classes[p_class] = []
            page_classes[p_class].append(pn)
            if info.get("should_extract_fields", True) and info.get("page_type") != "dimensional_drawing":
                extractable_pages.append(pn)
            if info.get("should_skip", False) or info.get("page_type") == "dimensional_drawing":
                skipped_pages.append(pn)
        for k in page_classes:
            page_classes[k].sort()
        extractable_pages.sort()
        skipped_pages.sort()
        document_profile = {
            "total_pages": total_pages,
            "page_classes": page_classes,
            "extractable_pages": extractable_pages,
            "skipped_pages": skipped_pages
        }

    # STEP 3 — Attach specifications directly
    specifications = merged_sections.get("sections", {})
    specification_conflicts = merged_sections.get("conflicts", [])

    # STEP 4 — Compute dynamic summary
    total_sections = len(specifications)
    total_fields = sum(len(sec.get("fields", {})) for sec in specifications.values())
    total_bullet_items = sum(len(sec.get("bullet_items", [])) for sec in specifications.values())
    total_notes = sum(len(sec.get("notes", [])) for sec in specifications.values())
    conflict_sections = set(c["section"] for c in specification_conflicts)
    sections_with_conflicts = len(conflict_sections)
    sections_with_duplicates = sum(1 for sec in specifications.values() if sec.get("duplicate_fields"))
    extractable_page_count = len(document_profile["extractable_pages"])
    
    summary = {
        "total_sections": total_sections,
        "total_fields": total_fields,
        "total_bullet_items": total_bullet_items,
        "total_notes": total_notes,
        "sections_with_conflicts": sections_with_conflicts,
        "sections_with_duplicates": sections_with_duplicates,
        "pages_processed": pages_processed,
        "extractable_page_count": extractable_page_count
    }

    # STEP 5 — Identify top-level document identifiers dynamically
    primary_identifier = "unknown"
    if metadata.get("job_number"):
        primary_identifier = metadata["job_number"]
    elif metadata.get("unit_tag"):
        primary_identifier = metadata["unit_tag"]
    elif metadata.get("model_number"):
        primary_identifier = metadata["model_number"]

    return {
        "primary_identifier": primary_identifier,
        "metadata": metadata,
        "metadata_conflicts": metadata_conflicts,
        "document_profile": document_profile,
        "specifications": specifications,
        "specification_conflicts": specification_conflicts,
        "summary": summary
    }
