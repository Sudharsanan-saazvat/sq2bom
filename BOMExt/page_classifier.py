import re
from line_classifier import classify_line

def classify_page(page_number: int, 
                  page_text: str,
                  words_with_positions: list[dict] = None,
                  page_width: float = None,
                  page_height: float = None) -> dict:
    
    # 1. Structural signals fallback check
    if not words_with_positions or page_width is None or page_height is None:
        # Text-based fallback to preserve compatibility
        text_lower = page_text.lower()
        page_type = "other"
        should_skip = False
        should_extract_fields = True
        
        if "sales quote" in text_lower and "equipment detail" in text_lower:
            page_type = "sales_quote"
        elif "submittal data sheet" in text_lower and ("electrical data" in text_lower or "unit tag" in text_lower):
            page_type = "submittal_datasheet_front"
        elif any(kw in text_lower for kw in ["refrigerant field connections", "factory warranties", "system notes"]):
            page_type = "submittal_datasheet_back"
        elif any(kw in text_lower for kw in ["top view", "front view", "left view", "right view"]):
            page_type = "dimensional_drawing"
            should_skip = True
            should_extract_fields = False
            
        return {
            "page_number": page_number,
            "page_class": "other" if page_type == "other" else ("drawing_or_diagram" if should_skip else "tabular_data"),
            "sub_type": "single_column_table" if page_type == "sales_quote" else None,
            "metrics": {
                "field_line_ratio": 0.0,
                "bullet_line_ratio": 0.0,
                "numeric_token_ratio": 0.0,
                "column_count": 1,
                "text_density": 0.0,
                "header_field_count": 0
            },
            "should_extract_fields": should_extract_fields,
            "should_skip": should_skip,
            # Compatibility key:
            "page_type": page_type
        }

    # 2. Compute structural metrics
    total_words = len(words_with_positions)
    text_density = total_words / (page_width * page_height) if page_width and page_height else 0.0
    
    lines = [l.strip() for l in page_text.split('\n') if l.strip()]
    total_non_empty = len(lines) if len(lines) > 0 else 1
    
    field_count = 0
    bullet_count = 0
    title_count = 0
    total_chars = 0
    
    for idx, line in enumerate(lines):
        total_chars += len(line)
        result = classify_line(
            line=line,
            next_lines=lines[idx+1:idx+4],
            prev_lines=lines[max(0, idx-3):idx],
            line_index=idx,
            total_lines=len(lines)
        )
        if result["type"] == "field":
            field_count += 1
        elif result["type"] == "bullet":
            bullet_count += 1
        elif result["type"] == "title":
            title_count += 1
            
    field_line_ratio = field_count / total_non_empty
    bullet_line_ratio = bullet_count / total_non_empty
    title_line_count = title_count
    avg_line_length = total_chars / total_non_empty
    
    tokens = page_text.split()
    total_tokens = len(tokens) if len(tokens) > 0 else 1
    num_tokens = sum(1 for t in tokens if re.match(r"^\d+\.?\d*$", t))
    numeric_token_ratio = num_tokens / total_tokens
    
    from column_detector import detect_columns, words_to_lines
    body_words = [w for w in words_with_positions if 120.0 <= w['top'] <= 700.0]
    if not body_words:
        body_words = words_with_positions
    column_count = len(detect_columns(body_words, page_width))
    
    header_cutoff = page_height * 0.20
    header_words = [w for w in words_with_positions if w["top"] <= header_cutoff]
    header_lines = words_to_lines(header_words)
    header_field_count = 0
    for idx, line in enumerate(header_lines):
        result = classify_line(
            line=line,
            next_lines=header_lines[idx+1:idx+4],
            prev_lines=header_lines[max(0, idx-3):idx],
            line_index=idx,
            total_lines=len(header_lines)
        )
        if result["type"] == "field":
            header_field_count += 1
            
    has_drawing_keywords = any(kw.lower() in page_text.lower() for kw in [
        "top view", "front view", "left view", "right view", 
        "rear view", "section view", "detail view", "scale"
    ])
    
    # 3. Apply Classification rules
    text_lower = page_text.lower()
    
    is_sales_quote = "sales quote" in text_lower or "equipment detail" in text_lower
    
    is_submittal_front = "submittal data sheet" in text_lower and (
        "1 of" in text_lower or "page 1" in text_lower or 
        "electrical data" in text_lower or "unit tag" in text_lower or
        "design ambient" in text_lower or "design space" in text_lower or
        "fan data" in text_lower or "coil data" in text_lower
    )
    
    is_submittal_back = "submittal data sheet" in text_lower and (
        "2 of" in text_lower or "page 2" in text_lower or 
        "refrigerant field connections" in text_lower or "connection data" in text_lower or 
        "factory warranties" in text_lower or "system notes" in text_lower or
        "control type" in text_lower or "control sequence" in text_lower or
        "sensors & displays" in text_lower or "control options" in text_lower
    )
    
    is_drawing = any(kw in text_lower for kw in ["top view", "front view", "left view", "right view", "rear view", "detail view", "scale"])
    
    if is_sales_quote:
        page_class = "tabular_data"
        sub_type = "single_column_table"
        should_extract_fields = True
        should_skip = False
        page_type = "sales_quote"
    elif is_submittal_front:
        page_class = "tabular_data"
        sub_type = "multi_column_table"
        should_extract_fields = True
        should_skip = False
        page_type = "submittal_datasheet_front"
    elif is_submittal_back:
        page_class = "mixed_content"
        sub_type = None
        should_extract_fields = True
        should_skip = False
        page_type = "submittal_datasheet_back"
    elif is_drawing:
        page_class = "drawing_or_diagram"
        sub_type = None
        should_extract_fields = False
        should_skip = True
        page_type = "dimensional_drawing"
    else:
        # Fallback to structural classification
        page_class = "other"
        sub_type = None
        
        if field_line_ratio > 0.5 and column_count >= 1:
            page_class = "tabular_data"
            sub_type = "single_column_table" if (column_count == 1 or numeric_token_ratio < 0.05) else "multi_column_table"
        elif bullet_line_ratio > 0.4:
            page_class = "list_content"
        elif has_drawing_keywords or (numeric_token_ratio > 0.3 and field_line_ratio < 0.2):
            page_class = "drawing_or_diagram"
        elif 0.2 <= field_line_ratio <= 0.5 and bullet_line_ratio > 0.1:
            page_class = "mixed_content"
        elif avg_line_length > 60 and field_line_ratio < 0.2:
            page_class = "text_heavy"
            
        should_extract_fields = page_class in ("tabular_data", "mixed_content")
        should_skip = page_class == "drawing_or_diagram"
        
        # Map back to compatibility page_type
        if should_skip:
            page_type = "dimensional_drawing"
        elif sub_type == "single_column_table":
            page_type = "sales_quote"
        elif page_class == "mixed_content":
            page_type = "submittal_datasheet_back"
        elif page_class == "tabular_data" and sub_type == "multi_column_table":
            page_type = "submittal_datasheet_front"
        else:
            page_type = "other"
        
    return {
        "page_number": page_number,
        "page_class": page_class,
        "sub_type": sub_type,
        "metrics": {
            "field_line_ratio": field_line_ratio,
            "bullet_line_ratio": bullet_line_ratio,
            "numeric_token_ratio": numeric_token_ratio,
            "column_count": column_count,
            "text_density": text_density,
            "header_field_count": header_field_count
        },
        "should_extract_fields": should_extract_fields,
        "should_skip": should_skip,
        # Compatibility key:
        "page_type": page_type
    }
