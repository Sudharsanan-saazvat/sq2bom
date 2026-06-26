import re

def detect_columns(words: list[dict], page_width: float, min_gap: float = 30.0) -> list[dict]:
    coverage = [0] * (int(page_width) + 1)
    for word in words:
        x0, x1 = int(word["x0"]), int(word["x1"])
        for x in range(max(0, x0), min(len(coverage) - 1, x1) + 1):
            coverage[x] += 1
    gaps = []
    current_run_start = None
    thresh = 3 if len(words) >= 100 else 0
    for x in range(len(coverage)):
        if coverage[x] <= thresh:
            if current_run_start is None:
                current_run_start = x
        else:
            if current_run_start is not None:
                run_len = x - current_run_start
                if run_len >= min_gap:
                    gaps.append((current_run_start, x - 1))
                current_run_start = None
    if current_run_start is not None:
        run_len = len(coverage) - current_run_start
        if run_len >= min_gap:
            gaps.append((current_run_start, len(coverage) - 1))
    edge_left = page_width * 0.05
    edge_right = page_width * 0.95
    filtered_gaps = [g for g in gaps if g[0] >= edge_left and g[1] <= edge_right]
    filtered_gaps.sort(key=lambda g: g[0])
    if not filtered_gaps:
        return [{"column_index": 0, "x_start": 0.0, "x_end": float(page_width)}]
    columns = []
    columns.append({"column_index": 0, "x_start": 0.0, "x_end": float(filtered_gaps[0][0])})
    for i in range(len(filtered_gaps) - 1):
        columns.append({"column_index": i + 1, "x_start": float(filtered_gaps[i][1]), "x_end": float(filtered_gaps[i+1][0])})
    columns.append({"column_index": len(filtered_gaps), "x_start": float(filtered_gaps[-1][1]), "x_end": float(page_width)})
    return columns

def assign_words_to_columns(words: list[dict], columns: list[dict]) -> dict[int, list[dict]]:
    col_words = {col["column_index"]: [] for col in columns}
    for w in words:
        x0, x1 = w["x0"], w["x1"]
        mid = (x0 + x1) / 2.0
        col_A = None
        col_B = None
        for col in columns:
            if col["x_start"] <= x0 <= col["x_end"]:
                col_A = col["column_index"]
            if col["x_start"] <= x1 <= col["x_end"]:
                col_B = col["column_index"]
        if col_A is not None and col_B is not None and col_A != col_B:
            assigned = None
            for col in columns:
                if col["x_start"] <= mid <= col["x_end"]:
                    assigned = col["column_index"]
                    break
            if assigned is None:
                assigned = col_A
        else:
            assigned = None
            for col in columns:
                if (col["x_start"] - 2.0) <= x0 <= (col["x_end"] + 2.0):
                    assigned = col["column_index"]
                    break
            if assigned is None:
                assigned = 0
        col_words[assigned].append(w)
    for col_idx in col_words:
        col_words[col_idx].sort(key=lambda w: (w["top"], w["x0"]))
    return col_words

def adaptive_min_gap(words: list[dict]) -> float:
    lines = {}
    for w in words:
        y = round(w["top"])
        if y not in lines:
            lines[y] = []
        lines[y].append(w)
    gaps = []
    for y in lines:
        sorted_w = sorted(lines[y], key=lambda w: w["x0"])
        for i in range(len(sorted_w) - 1):
            gap = sorted_w[i+1]["x0"] - sorted_w[i]["x1"]
            if gap > 0:
                gaps.append(gap)
    if not gaps:
        return 20.0
    gaps.sort()
    mid = len(gaps) // 2
    median_word_gap = gaps[mid] if len(gaps) % 2 == 1 else (gaps[mid - 1] + gaps[mid]) / 2.0
    return max(20.0, median_word_gap * 4)

def words_to_lines(words: list[dict], y_tolerance: float = 3.0) -> list[str]:
    if not words:
        return []
    sorted_w = sorted(words, key=lambda w: w["top"])
    groups = []
    for w in sorted_w:
        placed = False
        for group in groups:
            avg_top = sum(item["top"] for item in group) / len(group)
            if abs(w["top"] - avg_top) <= y_tolerance:
                group.append(w)
                placed = True
                break
        if not placed:
            groups.append([w])
    line_records = []
    for group in groups:
        group.sort(key=lambda w: w["x0"])
        line_str = ""
        for idx, w in enumerate(group):
            if idx == 0:
                line_str += w["text"]
            else:
                prev_w = group[idx - 1]
                gap = w["x0"] - prev_w["x1"]
                if gap > 8.0:
                    line_str += "    " + w["text"]
                else:
                    line_str += " " + w["text"]
        avg_top = sum(item["top"] for item in group) / len(group)
        line_records.append((avg_top, line_str))
    line_records.sort(key=lambda r: r[0])
    return [r[1] for r in line_records]

if __name__ == "__main__":
    mock_words = [
        {"x0": 50.0, "x1": 100.0, "top": 100.0, "bottom": 112.0, "text": "Voltage"},
        {"x0": 110.0, "x1": 150.0, "top": 100.1, "bottom": 112.1, "text": "Input"},
        {"x0": 50.0, "x1": 100.0, "top": 120.0, "bottom": 132.0, "text": "Frequency"},
        {"x0": 350.0, "x1": 400.0, "top": 100.0, "bottom": 112.0, "text": "Amperage"},
        {"x0": 410.0, "x1": 440.0, "top": 100.2, "bottom": 112.2, "text": "15"},
        {"x0": 450.0, "x1": 470.0, "top": 100.1, "bottom": 112.1, "text": "FLA"}
    ]
    width = 600.0
    gap = adaptive_min_gap(mock_words)
    print("Adaptive gap:", gap)
    cols = detect_columns(mock_words, width, min_gap=gap)
    print("Detected columns:", cols)
    assigned = assign_words_to_columns(mock_words, cols)
    for col_idx, w_list in assigned.items():
        print(f"Column {col_idx}: {[w['text'] for w in w_list]}")
    for col_idx, w_list in assigned.items():
        lines = words_to_lines(w_list)
        print(f"Column {col_idx} lines:", lines)
