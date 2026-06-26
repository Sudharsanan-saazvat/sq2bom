import re
import difflib
from page_classifier import classify_page
from field_parser import parse_column_text, is_noise_line, PAGE_TITLE_FRAGMENTS

def verify_extraction(final_record: dict, 
                      raw_pages: list[dict], 
                      classifications: dict = None) -> dict:
    
    def should_skip_page(page_num, clfs):
        if not clfs:
            return False
        info = clfs.get(page_num) or clfs.get(str(page_num))
        if info:
            return info.get("should_skip", False) or info.get("page_type") == "dimensional_drawing"
        return False

    def is_extractable_page(page_num, clfs):
        if not clfs:
            return True
        info = clfs.get(page_num) or clfs.get(str(page_num))
        if info:
            return info.get("should_extract_fields", True) and info.get("page_type") != "dimensional_drawing"
        return True

    # STEP 1 — Build raw_text_corpus
    corpus_parts = []
    for page in raw_pages:
        pn = page["page_number"]
        if not should_skip_page(pn, classifications):
            corpus_parts.append(page["text"])
    raw_text_corpus = " ".join(" ".join(corpus_parts).split()).lower().strip()

    # STEP 2 — MISSING FIELDS CHECK
    specifications = final_record.get("specifications", {})
    all_extracted_labels = []
    for sec_data in specifications.values():
        for lbl in sec_data.get("fields", {}).keys():
            all_extracted_labels.append(lbl)
            
    missing_fields = []
    
    for page in raw_pages:
        pn = page["page_number"]
        if not is_extractable_page(pn, classifications):
            continue
            
        lines = [line.strip() for line in page["text"].split('\n') if line.strip()]
        re_parsed = parse_column_text(lines, page_number=pn)
        
        for sec_name, sec_data in re_parsed.items():
            for label, value in sec_data.get("fields", {}).items():
                # Filter out noise lines before checking missing
                if is_noise_line(label):
                    continue
                if any(frag in label.lower() for frag in PAGE_TITLE_FRAGMENTS):
                    continue
                if any(kw in label.lower() for kw in ["ph:", "fax:", "tel:", "www.", "http", "sales@", "@"]):
                    continue
                if len(label.strip()) < 5:
                    continue
                if re.match(r"^\d+\.?\d*$", label.strip()):
                    continue
                    
                norm_lbl = " ".join(label.lower().strip().split())
                
                # Filter out section headers being parsed as labels in single-column re-pass
                is_section_header = False
                for sec_name in specifications.keys():
                    norm_sec_name = " ".join(sec_name.lower().strip().split())
                    if norm_lbl == norm_sec_name or norm_lbl in norm_sec_name or norm_sec_name in norm_lbl:
                        is_section_header = True
                        break
                if is_section_header:
                    continue
                
                # Check if norm_lbl exists in any spec section (with substring matching)
                found = False
                for fs_name, fs_data in specifications.items():
                    norm_keys = {" ".join(k.lower().strip().split()) for k in fs_data.get("fields", {}).keys()}
                    if norm_lbl in norm_keys:
                        found = True
                        break
                    for nk in norm_keys:
                        if nk in norm_lbl or norm_lbl in nk:
                            found = True
                            break
                    if found:
                        break
                        
                if not found:
                    closest_match = None
                    if all_extracted_labels:
                        matches = difflib.get_close_matches(label, all_extracted_labels, n=1, cutoff=0.6)
                        if matches:
                            closest_match = matches[0]
                    missing_fields.append({
                        "page": pn,
                        "label": label,
                        "value": value,
                        "closest_match": closest_match
                    })

    # STEP 3 — HALLUCINATION CHECK
    hallucinated_fields = []
    for section, sec_data in specifications.items():
        # Check standard fields
        for label, value in sec_data.get("fields", {}).items():
            if value is None:
                continue
            val_str = str(value)
            value_normalized = " ".join(val_str.lower().strip().split())
            if len(value_normalized) < 3:
                continue
            if value_normalized in {"n/a", "none", "null", "-"}:
                continue
            if value_normalized not in raw_text_corpus:
                hallucinated_fields.append({
                    "section": section,
                    "label": label,
                    "value": val_str,
                    "search_attempted": value_normalized[:50]
                })
        # Check duplicate fields
        for label, vals in sec_data.get("duplicate_fields", {}).items():
            for value in vals:
                if value is None:
                    continue
                val_str = str(value)
                value_normalized = " ".join(val_str.lower().strip().split())
                if len(value_normalized) < 3:
                    continue
                if value_normalized in {"n/a", "none", "null", "-"}:
                    continue
                if value_normalized not in raw_text_corpus:
                    hallucinated_fields.append({
                        "section": section,
                        "label": label,
                        "value": val_str,
                        "search_attempted": value_normalized[:50]
                    })

    # STEP 4 — STRUCTURAL CONSISTENCY CHECK
    structural_warnings = []
    for section, sec_data in specifications.items():
        fields_count = len(sec_data.get("fields", {}))
        bullets_count = len(sec_data.get("bullet_items", []))
        notes_count = len(sec_data.get("notes", []))
        
        if notes_count > fields_count * 2 and fields_count > 0:
            structural_warnings.append({
                "section": section,
                "issue": "high_note_to_field_ratio",
                "fields": fields_count,
                "notes": notes_count
            })
            
        if fields_count == 0 and bullets_count == 0 and notes_count > 0:
            structural_warnings.append({
                "section": section,
                "issue": "empty_section_with_notes"
            })

    # STEP 5 — DUPLICATE FIELDS SUMMARY
    duplicate_fields_summary = {}
    for section, sec_data in specifications.items():
        dup_fields = sec_data.get("duplicate_fields", {})
        if dup_fields:
            duplicate_fields_summary[section] = {}
            for label, vals in dup_fields.items():
                duplicate_fields_summary[section][label] = list(vals)

    # STEP 6 — COMPUTE SCORES
    total_fields = sum(len(sec.get("fields", {})) for sec in specifications.values())
    total_expected = total_fields + len(missing_fields)
    
    if total_expected > 0:
        completeness = ((total_expected - len(missing_fields)) / total_expected) * 100.0
    else:
        completeness = 100.0
        
    accuracy_penalty = len(hallucinated_fields) * 5
    accuracy_score = max(0.0, 100.0 - accuracy_penalty)
    
    if accuracy_score < 80.0 or len(hallucinated_fields) > 0:
        verification_status = "FAIL"
    elif completeness < 95.0 or len(structural_warnings) > 0:
        verification_status = "PASS_WITH_WARNINGS"
    else:
        verification_status = "PASS"
        
    if verification_status == "PASS":
        recommendation = "Accept as-is"
    elif verification_status == "PASS_WITH_WARNINGS":
        recommendation = "Manual review recommended for missing fields"
    else:
        recommendation = "Re-run extraction - data integrity issue detected"

    return {
        "verification_status": verification_status,
        "completeness_estimate": f"{completeness:.1f}%",
        "accuracy_score": f"{accuracy_score:.1f}%",
        "missing_fields": missing_fields,
        "hallucinated_fields": hallucinated_fields,
        "structural_warnings": structural_warnings,
        "duplicate_fields_summary": duplicate_fields_summary,
        "unresolved_conflicts": final_record.get("specification_conflicts", []),
        "recommendation": recommendation
    }
