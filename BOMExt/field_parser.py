import re
from line_classifier import classify_line

# Keep these here for backwards compatibility / verifier.py imports
PAGE_TITLE_FRAGMENTS = {
    "submittal", "mc™", "missioncritical", "jn", "rippling",
    "aboveair", "technologies", "packaged air handling unit",
    "nom.", "ac equipment", "rev ds", "data sheet"
}

DANGLING_ENDINGS = ("for", "the", "of", "in", "and", "a", "an",
                    "to", "by", "or", "with", "from", "at")

def is_noise_line(line: str) -> bool:
    from line_classifier import get_noise_signals
    if bool(get_noise_signals(line)):
        return True
    stripped_lower = line.strip().lower()
    if any(frag in stripped_lower for frag in PAGE_TITLE_FRAGMENTS):
        return True
    noise_kws = ["aboveair", "mountville", "frederick", "maryland", "technologies", 
                 "sales@", "submittal", "page ", "ph:", "fax:", "tel:", "www.", "http", "@", 
                 "21703", "usa"]
    if any(kw in stripped_lower for kw in noise_kws):
        return True
    return False

def is_bullet_line(line: str) -> bool:
    from line_classifier import is_bullet_prefix
    return is_bullet_prefix(line)

def parse_label_value_line(line: str) -> tuple[str, str] | None:
    from line_classifier import try_field_split
    res = try_field_split(line)
    if res:
        return (res["label"], res["value"])
    return None

def is_section_header(line: str, next_lines: list[str]) -> bool:
    stripped = line.strip()
    if not stripped:
        return False
    stripped_lower = stripped.lower()
    if any(frag in stripped_lower for frag in PAGE_TITLE_FRAGMENTS):
        return False
    words = stripped.split()
    if not words:
        return False
    if words[-1].lower() in DANGLING_ENDINGS or any(stripped_lower.endswith(" " + de) for de in DANGLING_ENDINGS) or stripped_lower in DANGLING_ENDINGS:
        return False
    from line_classifier import check_section_header
    cand, _ = check_section_header(line, next_lines)
    return cand

def parse_column_text(lines: list[str], 
                      column_index: int = 0,
                      page_number: int = 0) -> dict:
    current_section_name = "general"
    
    def empty_section():
        return {
            "fields": {},
            "duplicate_fields": {},
            "bullet_items": [],
            "notes": [],
            "source_column": column_index,
            "source_pages": set()
        }
        
    sections = {"general": empty_section()}
    
    i = 0
    while i < len(lines):
        line = lines[i]
        if is_noise_line(line):
            i += 1
            continue
            
        result = classify_line(
            line=line,
            next_lines=lines[i+1:i+4],
            prev_lines=lines[max(0, i-3):i],
            line_index=i,
            total_lines=len(lines)
        )
        
        line_type = result["type"]
        
        if line_type in ("noise", "title"):
            i += 1
            continue
            
        elif line_type == "section_header":
            if not is_section_header(line, lines[i+1:i+4]):
                i += 1
                continue
            current_section_name = line.strip()
            if current_section_name not in sections:
                sections[current_section_name] = empty_section()
            i += 1
            continue
            
        elif line_type == "field":
            label = result["label"]
            value = result["value"]
            sec = sections[current_section_name]
            sec["source_pages"].add(page_number)
            if label not in sec["fields"]:
                sec["fields"][label] = value
            else:
                if label not in sec["duplicate_fields"]:
                    sec["duplicate_fields"][label] = [sec["fields"][label]]
                sec["duplicate_fields"][label].append(value)
            i += 1
            continue
            
        elif line_type == "bullet":
            content = result["value"] or line.strip()
            bullet_match = (re.match(r"^[●•\-\*\>\+]\s+", content) or
                            re.match(r"^\d+[\.\)]\s+", content) or
                            re.match(r"^[a-zA-Z][\.\)]\s+", content))
            if bullet_match:
                content = content[bullet_match.end():].strip()
                
            sec = sections[current_section_name]
            sec["source_pages"].add(page_number)
            sec["bullet_items"].append(content)
            
            if i + 1 < len(lines):
                next_clf = classify_line(
                    lines[i+1],
                    lines[i+2:i+5],
                    lines[max(0, i-2):i+1],
                    line_index=i+1,
                    total_lines=len(lines)
                )
                next_line = lines[i+1]
                next_lines_lookahead = lines[i+2:i+5]
                is_continuation = (
                    next_clf["type"] == "continuation" or (
                        not is_bullet_line(next_line) and
                        not is_section_header(next_line, next_lines_lookahead) and
                        parse_label_value_line(next_line) is None and
                        not is_noise_line(next_line) and
                        len(next_line.strip().split()) <= 8 and
                        not re.match(r"^\d+\.", next_line.strip())
                    )
                )
                if is_continuation:
                    sec["bullet_items"][-1] += " " + next_line.strip()
                    i += 2
                    continue
            i += 1
            continue
            
        elif line_type == "continuation":
            sec = sections[current_section_name]
            sec["source_pages"].add(page_number)
            if sec["bullet_items"]:
                sec["bullet_items"][-1] += " " + line.strip()
            elif sec["fields"]:
                last_key = list(sec["fields"].keys())[-1]
                sec["fields"][last_key] += " " + line.strip()
            i += 1
            continue
            
        elif line_type == "note":
            sec = sections[current_section_name]
            sec["source_pages"].add(page_number)
            stripped = line.strip()
            if len(stripped) > 3:
                sec["notes"].append(stripped)
            i += 1
            continue
            
        else:
            i += 1
            
    if "general" in sections:
        gen = sections["general"]
        if not gen["fields"] and not gen["duplicate_fields"] and not gen["bullet_items"] and not gen["notes"]:
            del sections["general"]
            
    for sec_name in sections:
        sections[sec_name]["source_pages"] = sorted(list(sections[sec_name]["source_pages"]))
        
    return sections

if __name__ == "__main__":
    sample_lines = [
        "Project    Rippling",
        "Date    11-Mar-26",
        "Electrical Data",
        "Unit Power    277/1/60",
        "Unit Nameplate    25.0 FLA | 28.8 MCA | 40 MOP",
        "Compressor Data",
        "Comp 1 Type    2-Speed Scroll",
        "Comp 2 Type    N/A",
        "Unit Configuration & Airflow Patterns",
        "● Upflow: Free Front Return/Top Ducted Discharge",
        "● Top Piping Connections",
        "Some random notes line here with no columns"
    ]
    print("Testing parse_label_value_line:")
    print(parse_label_value_line("Project    Rippling"))
    print(parse_label_value_line("Electrical Data"))
    print("\nTesting parse_column_text:")
    import json
    parsed = parse_column_text(sample_lines)
    print(json.dumps(parsed, indent=2))
