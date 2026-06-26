import pdfplumber

def extract_page_text(pdf_path: str) -> list[dict]:
    res = []
    with pdfplumber.open(pdf_path) as pdf:
        for idx, page in enumerate(pdf.pages):
            text = page.extract_text(layout=True) or ""
            res.append({"page_number": idx + 1, "text": text})
    return res

def extract_words_with_positions(pdf_path: str, page_number: int) -> list[dict]:
    with pdfplumber.open(pdf_path) as pdf:
        page = pdf.pages[page_number - 1]
        return page.extract_words()

def detect_columns(words: list[dict], page_width: float, gap_threshold: float = 40.0) -> list[dict]:
    if not words:
        return [{"column_index": 1, "x_start": 0.0, "x_end": float(page_width)}]
    
    body_words = [w for w in words if 120.0 <= w['top'] <= 700.0]
    if not body_words:
        body_words = words
        
    x0s = sorted(list(set(w['x0'] for w in body_words)))
    
    gaps = []
    for i in range(len(x0s) - 1):
        x_start = x0s[i]
        x_end = x0s[i+1]
        if x_end - x_start > gap_threshold:
            spanning = False
            for w in body_words:
                if w['x0'] <= x_start and w['x1'] >= x_end:
                    spanning = True
                    break
            if not spanning:
                gaps.append((x_start, x_end))
            
    if not gaps:
        return [{"column_index": 1, "x_start": 0.0, "x_end": float(page_width)}]
        
    cols = []
    current_start = 0.0
    for idx, (g_start, g_end) in enumerate(gaps):
        cols.append({
            "column_index": idx + 1,
            "x_start": current_start,
            "x_end": g_start
        })
        current_start = g_end
    cols.append({
        "column_index": len(gaps) + 1,
        "x_start": current_start,
        "x_end": float(page_width)
    })
    return cols

def split_words_by_columns(words: list[dict], column_boundaries: list[dict]) -> dict[int, list]:
    col_dict = {col['column_index']: [] for col in column_boundaries}
    for w in words:
        for col in column_boundaries:
            if (col['x_start'] - 1.0) <= w['x0'] <= (col['x_end'] + 1.0):
                col_dict[col['column_index']].append(w)
                break
    return col_dict

def words_to_lines(words: list[dict]) -> list[str]:
    if not words:
        return []
    sorted_words = sorted(words, key=lambda x: round(x['top']))
    lines = []
    current_line = [sorted_words[0]]
    for w in sorted_words[1:]:
        w_top = round(w['top'])
        ref_top = round(current_line[0]['top'])
        if abs(w_top - ref_top) <= 2:
            current_line.append(w)
        else:
            lines.append(current_line)
            current_line = [w]
    lines.append(current_line)
    
    lines = sorted(lines, key=lambda line: round(line[0]['top']))
    
    result_lines = []
    for line in lines:
        sorted_line = sorted(line, key=lambda w: w['x0'])
        line_str = ""
        for idx, w in enumerate(sorted_line):
            if idx == 0:
                line_str += w['text']
            else:
                prev_w = sorted_line[idx - 1]
                gap = w['x0'] - prev_w['x1']
                if gap > 8.0:
                    line_str += "    " + w['text']
                else:
                    line_str += " " + w['text']
        result_lines.append(line_str)
    return result_lines
