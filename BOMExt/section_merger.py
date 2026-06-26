import re

def merge_sections(section_results: list[dict]) -> dict:
    norm_to_canonical = {}
    merged_sections = {}
    conflicts = []
    first_seen_page = {}
    all_duplicates = {}
    
    for item in section_results:
        page_number = item["page_number"]
        column_index = item["column_index"]
        sections_dict = item.get("sections", {})
        
        for section_name, section_data in sections_dict.items():
            norm = re.sub(r"\s+", " ", section_name.strip().lower())
            if not norm:
                continue
            canonical = norm_to_canonical.setdefault(norm, section_name)
            
            if canonical not in merged_sections:
                merged_sections[canonical] = {
                    "fields": {},
                    "duplicate_fields": {},
                    "bullet_items": [],
                    "notes": [],
                    "source_pages": set(),
                    "source_columns": set()
                }
                
            target = merged_sections[canonical]
            target["source_pages"].update(section_data.get("source_pages", [page_number]))
            target["source_columns"].add(column_index)
            
            # MERGE FIELDS
            for label, value in section_data.get("fields", {}).items():
                if label not in target["fields"]:
                    target["fields"][label] = value
                    first_seen_page[(canonical, label)] = page_number
                else:
                    if target["fields"][label] != value:
                        existing_page = first_seen_page.get((canonical, label), page_number)
                        conflicts.append({
                            "section": canonical,
                            "field": label,
                            "existing_value": target["fields"][label],
                            "new_value": value,
                            "new_value_page": page_number,
                            "new_value_column": column_index,
                            "values": [
                                {"page": existing_page, "value": target["fields"][label]},
                                {"page": page_number, "value": value}
                            ]
                        })
                        
            # MERGE DUPLICATE FIELDS
            dup_fields = section_data.get("duplicate_fields", {})
            if dup_fields:
                if canonical not in all_duplicates:
                    all_duplicates[canonical] = {}
                sec_duplicates = all_duplicates[canonical]
                
                for label, values in dup_fields.items():
                    if label not in target["duplicate_fields"]:
                        target["duplicate_fields"][label] = []
                    for v in values:
                        if v not in target["duplicate_fields"][label]:
                            target["duplicate_fields"][label].append(v)
                            
                    # Track in all_duplicates
                    if label not in sec_duplicates:
                        sec_duplicates[label] = []
                    for v in values:
                        sec_duplicates[label].append({
                            "page": page_number,
                            "value": v
                        })
                        
            # MERGE BULLET ITEMS
            for b_item in section_data.get("bullet_items", []):
                if b_item not in target["bullet_items"]:
                    target["bullet_items"].append(b_item)
                    
            # MERGE NOTES
            for note in section_data.get("notes", []):
                if note not in target["notes"]:
                    target["notes"].append(note)
                    
    # Fields vs Duplicate Fields conflict check
    for canonical, target in merged_sections.items():
        for label in target["fields"]:
            if label in target["duplicate_fields"]:
                unique_vals = list(set([target["fields"][label]] + target["duplicate_fields"][label]))
                if len(unique_vals) > 1:
                    if not any(c["section"] == canonical and c["field"] == label for c in conflicts):
                        existing_page = first_seen_page.get((canonical, label), 1)
                        conflicts.append({
                            "section": canonical,
                            "field": label,
                            "existing_value": target["fields"][label],
                            "new_value": target["duplicate_fields"][label][0],
                            "new_value_page": existing_page,
                            "new_value_column": 0,
                            "values": [{"page": existing_page, "value": val} for val in unique_vals]
                        })

    # Post-process: Convert sets to sorted lists, remove empty ghost sections
    ghost_keys = []
    for canonical, target in list(merged_sections.items()):
        target["source_pages"] = sorted(list(target["source_pages"]))
        target["source_columns"] = sorted(list(target["source_columns"]))
        if not target["fields"] and not target["bullet_items"] and not target["notes"]:
            ghost_keys.append(canonical)
            
    for gk in ghost_keys:
        del merged_sections[gk]
        
    # Compute section stats
    total_sections = len(merged_sections)
    total_fields = sum(len(sec["fields"]) for sec in merged_sections.values())
    total_bullets = sum(len(sec["bullet_items"]) for sec in merged_sections.values())
    multi_page_sections = [name for name, sec in merged_sections.items() if len(sec["source_pages"]) >= 2]
    conflict_count = len(conflicts)
    
    section_stats = {
        "total_sections": total_sections,
        "total_fields": total_fields,
        "total_bullets": total_bullets,
        "multi_page_sections": multi_page_sections,
        "conflict_count": conflict_count
    }
    
    return {
        "sections": merged_sections,
        "conflicts": conflicts,
        "all_duplicates": all_duplicates,
        "section_stats": section_stats
    }
