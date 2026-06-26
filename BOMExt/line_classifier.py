import re

def is_bullet_prefix(text: str) -> bool:
    stripped = text.strip()
    if stripped in {"●", "•", "-", "*", ">", "+"}:
        return True
    return bool(
        re.match(r"^[●•\-\*\>\+]\s+", stripped) or
        re.match(r"^\d+[\.\)]\s+", stripped) or
        re.match(r"^[a-zA-Z][\.\)]\s+", stripped)
    )

def try_field_split(line: str) -> dict | None:
    # Primary split: find first run of 2+ spaces
    match = re.search(r'\s{2,}', line)
    if match:
        start, end = match.start(), match.end()
        label = line[:start].strip()
        value = line[end:].strip()
        if label and value and not is_bullet_prefix(label) and not re.match(r"^\d+\.?\d*$", label):
            return {"label": label, "value": value, "split_type": "primary"}
            
    # Fallback split: single space split on numeric pattern
    # We find all matches and try them from right to left (last to first)
    matches = list(re.finditer(r'\s(\d+[\.,]?\d*\s*[A-Za-z°²³/]+)', line))
    if matches:
        for match in reversed(matches):
            val_start = match.start() + 1
            label = line[:val_start].strip()
            value = line[val_start:].strip()
            
            # Reject if label ends with slash, hyphen, or comma
            if label.endswith('/') or label.endswith(' /') or label.endswith('-') or label.endswith(','):
                continue
                
            if label and value and not is_bullet_prefix(label) and not re.match(r"^\d+\.?\d*$", label):
                return {"label": label, "value": value, "split_type": "fallback"}
                
    return None

def get_noise_signals(line: str) -> list[str]:
    stripped = line.strip()
    if not stripped:
        return ["empty_or_whitespace"]
    signals = []
    if re.match(r"^https?://", stripped, re.IGNORECASE) or re.match(r"^\S+\.\S+/\S*", stripped, re.IGNORECASE) or re.match(r"^www\.", stripped, re.IGNORECASE):
        signals.append("url_pattern")
    if re.match(r"^\S+@\S+\.\S+", stripped, re.IGNORECASE):
        signals.append("email_pattern")
    if re.match(r"^(Ph|Fax|Tel|Phone|F)\s*:\s*[\+\(]?\d", stripped, re.IGNORECASE):
        signals.append("phone_fax_pattern")
    if re.match(r"^\d+\.?\d*$", stripped):
        signals.append("purely_numeric")
    if re.match(r"^\d{1,5}\s+[A-Z][a-z]+", stripped):
        signals.append("postal_address_pattern")
    if re.match(r"^[A-Z][a-z]+,\s*[A-Z]{2}\s+\d{5}", stripped):
        signals.append("city_state_zip_pattern")
    if len(stripped) <= 1:
        signals.append("single_char_or_symbol")
    return signals

def get_noise_signals_full(line: str, next_lines: list[str]) -> list[str]:
    signals = get_noise_signals(line)
    # isolated_noise_cluster only applies if the current line itself is already noise
    if signals and next_lines and all(get_noise_signals(nl) for nl in next_lines):
        signals.append("isolated_noise_cluster")
    return signals

def check_section_header(line: str, next_lines: list[str]) -> tuple[bool, float]:
    stripped = line.strip()
    if not stripped:
        return False, 0.0
    if try_field_split(line) is not None:
        return False, 0.0
    if is_bullet_prefix(line):
        return False, 0.0
    if get_noise_signals_full(line, next_lines):
        return False, 0.0
        
    words = stripped.split()
    if not (1 <= len(words) <= 7):
        return False, 0.0
        
    DANGLING_WORDS = {"for", "the", "of", "in", "and", "a", "an", "to", 
                      "by", "or", "with", "from", "at", "is", "are", "was"}
    if words and words[-1].lower() in DANGLING_WORDS:
        return False, 0.0
        
    next_non_empty = [nl for nl in next_lines if nl.strip()][:3]
    if not next_non_empty:
        return False, 0.0
        
    has_valid_next = False
    for idx, nl in enumerate(next_non_empty):
        if is_bullet_prefix(nl) or try_field_split(nl) is not None:
            if idx == 0:
                return True, 0.85
            else:
                has_valid_next = True
                break
        if (try_field_split(nl) is None 
            and not is_bullet_prefix(nl) 
            and len(nl.strip().split()) <= 6
            and not get_noise_signals_full(nl, [])):
            break
            
    if has_valid_next:
        return True, 0.70
        
    return False, 0.0

def classify_line(line: str, next_lines: list[str], prev_lines: list[str], line_index: int = None, total_lines: int = None) -> dict:
    # Priority 1 - Noise
    noise_sigs = get_noise_signals_full(line, next_lines)
    if noise_sigs:
        confidence = 0.95 if len(noise_sigs) >= 2 else 0.75
        return {
            "type": "noise",
            "label": None,
            "value": None,
            "confidence": confidence,
            "signals": noise_sigs
        }
        
    # Priority 2 - Title
    is_first_10 = False
    if line_index is not None and total_lines is not None and total_lines > 0:
        is_first_10 = (line_index / total_lines) <= 0.10
        
    if is_first_10:
        # no label-value gap
        if try_field_split(line) is None:
            # immediately next non-empty line is also not a field
            next_non_empty = None
            for nl in next_lines:
                if nl.strip():
                    next_non_empty = nl
                    break
            # Ensure it is not a section header candidate
            is_header_cand, _ = check_section_header(line, next_lines)
            if not is_header_cand:
                if next_non_empty is None or try_field_split(next_non_empty) is None:
                    stripped = line.strip()
                    if re.search(r"[a-zA-Z]", stripped) and (stripped.istitle() or stripped.isupper()):
                        return {
                            "type": "title",
                            "label": None,
                            "value": None,
                            "confidence": 0.8,
                            "signals": ["first_10_percent", "title_case_or_caps", "no_field_next"]
                        }
                    
    # Priority 3 - Field
    field_res = try_field_split(line)
    if field_res is not None:
        confidence = 0.95 if field_res["split_type"] == "primary" else 0.75
        signal_name = "primary_gap_split" if field_res["split_type"] == "primary" else "fallback_numeric_split"
        return {
            "type": "field",
            "label": field_res["label"],
            "value": field_res["value"],
            "confidence": confidence,
            "signals": [signal_name]
        }
        
    # Priority 4 - Bullet
    if is_bullet_prefix(line):
        return {
            "type": "bullet",
            "label": None,
            "value": None,
            "confidence": 0.95,
            "signals": ["has_bullet_marker"]
        }
        
    # Priority 5 - Continuation
    has_prev_bullet_or_field = False
    prev_ends_without_punc = False
    if prev_lines:
        last_prev = prev_lines[-1]
        if is_bullet_prefix(last_prev) or try_field_split(last_prev) is not None:
            has_prev_bullet_or_field = True
        last_prev_stripped = last_prev.strip()
        if last_prev_stripped:
            prev_ends_without_punc = last_prev_stripped[-1] not in {".", "!", "?"}
            
    is_header_cand, header_conf = check_section_header(line, next_lines)
    
    if (has_prev_bullet_or_field and 
        not is_bullet_prefix(line) and 
        try_field_split(line) is None and 
        len(line.strip().split()) <= 10 and 
        not is_header_cand and 
        prev_ends_without_punc):
        
        return {
            "type": "continuation",
            "label": None,
            "value": None,
            "confidence": 0.7,
            "signals": ["prev_bullet_or_field", "no_punctuation_prev", "no_bullet_or_field_curr"]
        }
        
    # Priority 6 - Section Header
    if is_header_cand:
        return {
            "type": "section_header",
            "label": None,
            "value": None,
            "confidence": header_conf,
            "signals": ["no_field_or_bullet_curr", "valid_next_lines", "word_count_1to7"]
        }
        
    # Priority 7 - Note (catch-all)
    return {
        "type": "note",
        "label": None,
        "value": None,
        "confidence": 0.5,
        "signals": ["catch_all"]
    }

if __name__ == "__main__":
    test_cases = [
        ("", [], [], None, None), 
        ("www.example.com", [], [], None, None), 
        ("Ph: +1 (555) 019-2834", [], [], None, None), 
        ("TECHNICAL REPORT ON SYSTEM PERFORMANCE", ["By John Doe"], [], 0, 100), 
        ("Voltage Input   230 Volts", [], [], None, None), 
        ("Compressor Power 3.5 kW", [], [], None, None), 
        ("● Low noise operation", ["for high efficiency applications"], [], None, None), 
        ("for high efficiency applications", [], ["● Low noise operation"], None, None), 
        ("Physical Dimensions", ["Weight   150 lbs"], [], None, None), 
        ("This is a general description of the HVAC equipment.", [], [], None, None)
    ]
    
    import json
    print("Running line classification test cases:\n")
    for idx, (line, next_lines, prev_lines, line_idx, total_lns) in enumerate(test_cases, 1):
        res = classify_line(line, next_lines, prev_lines, line_idx, total_lns)
        safe_line = line.encode('ascii', errors='replace').decode('ascii')
        print(f"CASE {idx}: '{safe_line}'")
        print(json.dumps(res, indent=2))
        print("-" * 50)
