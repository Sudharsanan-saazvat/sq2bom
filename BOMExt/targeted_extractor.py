import re
import difflib
import label_registry

def _normalize(s: str, case_sensitive: bool) -> str:
    """Normalize string: strip whitespace, collapse multiple spaces, lower case if not case_sensitive."""
    if not isinstance(s, str):
        s = str(s)
    s = re.sub(r"\s+", " ", s.strip())
    return s if case_sensitive else s.lower()

def _match_single(search: str, candidate: str, strategy: str, case_sensitive: bool) -> tuple[bool, float]:
    """Perform match on normalized strings using the chosen strategy."""
    s = _normalize(search, case_sensitive)
    c = _normalize(candidate, case_sensitive)
    
    if strategy == "exact":
        matched = (s == c)
        score = 1.0 if matched else 0.0
        return matched, score
        
    elif strategy == "contains":
        matched = (s in c) or (c in s)
        if matched:
            longer = max(len(s), len(c))
            shorter = min(len(s), len(c))
            score = shorter / longer if longer > 0 else 0.0
        else:
            score = 0.0
        return matched, score
        
    elif strategy == "fuzzy":
        score = difflib.SequenceMatcher(None, s, c).ratio()
        matched = (score >= 0.75)
        return matched, score
        
    return False, 0.0

def match_label(search_label: str,
                candidate_label: str,
                strategy: str,
                case_sensitive: bool,
                aliases: list[str] = None) -> dict:
    """Compare search label (and its aliases) against a candidate label."""
    if aliases is None:
        aliases = []
        
    # 1. Check aliases first using the same strategy
    for alias in aliases:
        matched, score = _match_single(alias, candidate_label, strategy, case_sensitive)
        if matched:
            return {
                "matched": True,
                "score": score,
                "match_type": "alias",
                "matched_via": alias
            }
            
    # 2. Check main label
    matched, score = _match_single(search_label, candidate_label, strategy, case_sensitive)
    if matched:
        return {
            "matched": True,
            "score": score,
            "match_type": strategy,
            "matched_via": search_label
        }
        
    return {
        "matched": False,
        "score": score,
        "match_type": None,
        "matched_via": None
    }

def search_in_record(final_record: dict, label_ids: list[str] = None) -> dict:
    """Search extracted specifications and bullet items for user-defined labels."""
    all_registry_labels = label_registry.list_labels()
    
    if label_ids:
        target_ids = set(label_ids)
        selected_labels = [l for l in all_registry_labels if l["id"] in target_ids]
    else:
        selected_labels = all_registry_labels
        
    results = {}
    found_count = 0
    not_found_labels = []
    total_matches_found = 0
    sum_match_scores = 0.0
    
    specifications = final_record.get("specifications", {})
    
    for registry_label in selected_labels:
        results_for_label = []
        reg_label_str = registry_label["label"]
        strategy = registry_label["match_strategy"]
        case_sensitive = registry_label["case_sensitive"]
        aliases = registry_label.get("aliases", [])
        
        # A. Search fields
        for section_name, section_data in specifications.items():
            fields = section_data.get("fields", {})
            for field_label, field_value in fields.items():
                match = match_label(
                    search_label=reg_label_str,
                    candidate_label=field_label,
                    strategy=strategy,
                    case_sensitive=case_sensitive,
                    aliases=aliases
                )
                if match["matched"]:
                    results_for_label.append({
                        "section": section_name,
                        "field_label": field_label,
                        "field_value": field_value,
                        "match_score": match["score"],
                        "match_type": match["match_type"],
                        "matched_via": match["matched_via"],
                        "source_pages": section_data.get("source_pages", [])
                    })
                    
        # B. Search bullets (substring / contains match on main label only)
        for section_name, section_data in specifications.items():
            bullets = section_data.get("bullet_items", [])
            for bullet in bullets:
                if reg_label_str.lower() in bullet.lower():
                    results_for_label.append({
                        "section": section_name,
                        "field_label": "[bullet]",
                        "field_value": bullet,
                        "match_score": 0.6,
                        "match_type": "contains",
                        "matched_via": reg_label_str,
                        "source_pages": section_data.get("source_pages", [])
                    })
                    
        # Sort by match_score descending, keep top 5
        results_for_label.sort(key=lambda x: x["match_score"], reverse=True)
        results_for_label = results_for_label[:5]
        
        found = len(results_for_label) > 0
        if found:
            found_count += 1
            best_match = results_for_label[0]
        else:
            best_match = None
            not_found_labels.append(reg_label_str)
            
        results[registry_label["id"]] = {
            "label": reg_label_str,
            "category": registry_label["category"],
            "found": found,
            "best_match": best_match,
            "all_matches": results_for_label,
            "match_count": len(results_for_label)
        }
        
        for r in results_for_label:
            total_matches_found += 1
            sum_match_scores += r["match_score"]
            
    avg_match_score = sum_match_scores / total_matches_found if total_matches_found > 0 else 0.0
    
    return {
        "search_labels_used": len(selected_labels),
        "results": results,
        "found_count": found_count,
        "not_found_labels": not_found_labels,
        "search_summary": {
            "total_labels_searched": len(selected_labels),
            "total_matches_found": total_matches_found,
            "avg_match_score": avg_match_score
        }
    }

def export_results(search_results: dict, format: str = "flat") -> list[dict]:
    """Format matched results into a flat list or list grouped by category."""
    flat_rows = []
    
    for label_id, res in search_results.get("results", {}).items():
        best = res.get("best_match")
        flat_rows.append({
            "label": res["label"],
            "category": res["category"] or "",
            "found": res["found"],
            "value": best["field_value"] if best else None,
            "section": best["section"] if best else None,
            "match_score": best["match_score"] if best else None,
            "source_pages": best["source_pages"] if best else None
        })
        
    if format == "flat":
        return flat_rows
        
    elif format == "grouped":
        category_map = {}
        for row in flat_rows:
            cat = row["category"]
            category_map.setdefault(cat, []).append(row)
            
        # Sort labels within each category alphabetically
        for cat in category_map:
            category_map[cat].sort(key=lambda x: x["label"])
            
        grouped = []
        for cat in sorted(category_map.keys()):
            grouped.append({
                "category": cat,
                "labels": category_map[cat]
            })
        return grouped
        
    return []
