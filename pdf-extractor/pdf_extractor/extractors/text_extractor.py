import os
import re
import yaml
import json
import fitz

class TextExtractor:
    """
    Extracts text from PDF pages using row-position-aware grouping.
    Groups text spans by Y-coordinate and sorts them by X-coordinate.
    Supports an optional in-memory schema (dict or JSON string) to override on-disk schema.
    """
    def __init__(self, settings_path="pdf_extractor/config/settings.yaml", schema_path="pdf_extractor/config/field_schema.json", schema=None):
        # Resolve settings path
        if not os.path.exists(settings_path):
            settings_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "pdf_extractor", "config", "settings.yaml")
        
        with open(settings_path, "r", encoding="utf-8") as f:
            self.settings = yaml.safe_load(f)
            
        # Load schema: prefer provided in-memory schema, else load from file
        if schema is not None:
            try:
                if isinstance(schema, str):
                    self.schema = json.loads(schema)
                else:
                    self.schema = schema
            except Exception:
                # Fallback to disk if provided schema invalid
                schema = None

        if schema is None:
            # Resolve schema path
            if not os.path.exists(schema_path):
                schema_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "pdf_extractor", "config", "field_schema.json")
            with open(schema_path, "r", encoding="utf-8") as f:
                self.schema = json.load(f)

        ext_config = self.settings.get("extraction", {})
        self.y_tolerance = ext_config.get("y_tolerance", 3.0)
        self.x_merge_tolerance = ext_config.get("x_merge_tolerance", 5.0)
        
        ignore_list = ext_config.get("ignore_patterns", [])
        self.ignore_regexes = [re.compile(pattern) for pattern in ignore_list]
        
        self.normalizations = ext_config.get("normalizations", [])
        
        from pdf_extractor.extractors.layout_detector import LayoutDetector
        self.layout_detector = LayoutDetector(settings_path=settings_path)

        
    def _normalize_text(self, text: str) -> str:
        """Applies configured character normalizations to the text."""
        normalized = text
        for norm in self.normalizations:
            pattern = norm["pattern"]
            replacement = norm["replacement"]
            # Convert python string escape sequences
            pattern = pattern.encode().decode('unicode_escape')
            replacement = replacement.encode().decode('unicode_escape')
            normalized = re.sub(pattern, replacement, normalized)
        return normalized.strip()

    def _should_ignore(self, text: str) -> bool:
        """Checks if the text matches any of the ignore patterns."""
        cleaned = text.strip()
        if not cleaned:
            return True
        for regex in self.ignore_regexes:
            if regex.search(cleaned):
                return True
        return False

    def extract_spans(self, page) -> list[dict]:
        """Extracts and normalizes raw text spans with position information."""
        spans = []
        blocks = page.get_text("dict")["blocks"]
        for b in blocks:
            if "lines" in b:
                for l in b["lines"]:
                    for s in l["spans"]:
                        text = self._normalize_text(s["text"])
                        if self._should_ignore(text):
                            continue
                        spans.append({
                            "bbox": s["bbox"],
                            "text": text,
                            "ymin": s["bbox"][1],
                            "ymax": s["bbox"][3],
                            "xmin": s["bbox"][0],
                            "xmax": s["bbox"][2],
                            "y_center": (s["bbox"][1] + s["bbox"][3]) / 2
                        })
        return spans

    def group_spans_into_rows(self, spans: list[dict]) -> list[list[dict]]:
        """Groups spans that are close vertically (within y_tolerance) into rows."""
        if not spans:
            return []
            
        # Sort spans primarily by vertical center
        spans_sorted = sorted(spans, key=lambda s: s["y_center"])
        
        rows = []
        current_row = [spans_sorted[0]]
        
        for span in spans_sorted[1:]:
            avg_y_center = sum(s["y_center"] for s in current_row) / len(current_row)
            if abs(span["y_center"] - avg_y_center) <= self.y_tolerance:
                current_row.append(span)
            else:
                rows.append(current_row)
                current_row = [span]
        rows.append(current_row)
        return rows

    def merge_row_spans(self, row_spans: list[dict]) -> list[str]:
        """Sorts row spans horizontally and merges those that are very close."""
        if not row_spans:
            return []
            
        # Sort horizontally
        spans_sorted = sorted(row_spans, key=lambda s: s["xmin"])
        
        merged_texts = []
        current_span = spans_sorted[0]
        
        for next_span in spans_sorted[1:]:
            gap = next_span["xmin"] - current_span["xmax"]
            if gap <= self.x_merge_tolerance:
                current_span = {
                    "xmin": current_span["xmin"],
                    "xmax": max(current_span["xmax"], next_span["xmax"]),
                    "text": current_span["text"] + " " + next_span["text"],
                    "ymin": min(current_span["ymin"], next_span["ymin"]),
                    "ymax": max(current_span["ymax"], next_span["ymax"])
                }
            else:
                merged_texts.append(current_span["text"].strip())
                current_span = next_span
                
        merged_texts.append(current_span["text"].strip())
        return merged_texts

    def extract_rows(self, page) -> list[list[str]]:
        """Extracts text rows from the page, maintaining layout columns."""
        spans = self.extract_spans(page)
        if not spans:
            return []
            
        x_split = self.layout_detector.detect_column_split(page)
        
        if x_split is not None:
            left_spans = []
            right_spans = []
            for s in spans:
                x_center = (s["xmin"] + s["xmax"]) / 2
                if x_center < x_split:
                    left_spans.append(s)
                else:
                    right_spans.append(s)
                    
            left_grouped = self.group_spans_into_rows(left_spans)
            right_grouped = self.group_spans_into_rows(right_spans)
            
            left_rows = []
            for row_spans in left_grouped:
                row_texts = self.merge_row_spans(row_spans)
                if row_texts:
                    left_rows.append(row_texts)
                    
            right_rows = []
            for row_spans in right_grouped:
                row_texts = self.merge_row_spans(row_spans)
                if row_texts:
                    right_rows.append(row_texts)
                    
            return left_rows + right_rows
        else:
            grouped_spans = self.group_spans_into_rows(spans)
            rows = []
            for row_spans in grouped_spans:
                row_texts = self.merge_row_spans(row_spans)
                if row_texts:
                    rows.append(row_texts)
            return rows

    def extract_key_values(self, page_or_rows) -> list[dict]:
        """
        Processes rows to pair labels and values using layout positioning and schemas.
        """
        if isinstance(page_or_rows, list):
            rows = page_or_rows
        else:
            rows = self.extract_rows(page_or_rows)
            
        pairs = []
        schema_fields = self.schema.get("fields", {})
        
        # Compile all field regexes
        field_regexes = {}
        for name, spec in schema_fields.items():
            if "validation_regex" in spec:
                field_regexes[name] = re.compile(spec["validation_regex"])
                
        i = 0
        while i < len(rows):
            row = rows[i]
            if not row:
                i += 1
                continue
                
            # Heuristic 1: Check if any element in the row matches a specific validation regex
            row_mapped = False
            for col_idx, col_val in enumerate(row):
                for field_name, regex in field_regexes.items():
                    if regex.match(col_val):
                        pairs.append({
                            "key": field_name,
                            "value": col_val,
                            "row_index": i,
                            "source": "deterministic"
                        })
                        row_mapped = True
            
            if row_mapped:
                i += 1
                continue
            
            # Heuristic 2: Standard label-value column pairing
            if len(row) >= 2:
                # Split side-by-side pairs if row has an even number of elements
                if len(row) % 2 == 0:
                    for k in range(0, len(row), 2):
                        label = row[k]
                        value = row[k + 1]
                        matched_key = label
                        for field_name, spec in schema_fields.items():
                            aliases = [field_name] + spec.get("aliases", [])
                            if any(a.lower() == label.lower() for a in aliases):
                                matched_key = field_name
                                break
                        pairs.append({
                            "key": matched_key,
                            "value": value,
                            "row_index": i,
                            "source": "deterministic"
                        })
                else:
                    label = row[0]
                    value = " ".join(row[1:])
                    matched_key = label
                    for field_name, spec in schema_fields.items():
                        aliases = [field_name] + spec.get("aliases", [])
                        if any(a.lower() == label.lower() for a in aliases):
                            matched_key = field_name
                            break
                    pairs.append({
                        "key": matched_key,
                        "value": value,
                        "row_index": i,
                        "source": "deterministic"
                    })
                i += 1
            elif len(row) == 1:
                label = row[0]
                matched_key = None
                for field_name, spec in schema_fields.items():
                    aliases = [field_name] + spec.get("aliases", [])
                    if any(a.lower() == label.lower() for a in aliases):
                        matched_key = field_name
                        break
                
                if matched_key:
                    if i + 1 < len(rows) and len(rows[i + 1]) == 1:
                        pairs.append({
                            "key": matched_key,
                            "value": rows[i + 1][0],
                            "row_index": i,
                            "source": "deterministic"
                        })
                        i += 2
                    else:
                        pairs.append({
                            "key": matched_key,
                            "value": "",
                            "row_index": i,
                            "source": "deterministic"
                        })
                        i += 1
                else:
                    # Unknown key
                    pairs.append({
                        "key": label,
                        "value": "",
                        "row_index": i,
                        "source": "deterministic"
                    })
                    i += 1
            else:
                i += 1
                
        return pairs

    def extract_key_values_from_rows(self, rows: list[list[str]]) -> list[dict]:
        """
        Convenience wrapper to extract raw pairs from row list.
        """
        return self.extract_key_values(rows)

    def clean_pairs(self, pairs: list[dict]) -> dict:
        """
        Cleans, formats, validates, and rates confidence of raw key-value pairs.
        """
        schema_fields = self.schema.get("fields", {})
        
        # Compile schema regexes for quick validation
        field_regexes = {}
        for name, spec in schema_fields.items():
            if "validation_regex" in spec:
                field_regexes[name] = re.compile(spec["validation_regex"])
                
        cleaned = {}
        for p in pairs:
            k = p["key"]
            v = p["value"]
            
            # Filter: only keep keys that are defined in the schema
            if k not in schema_fields:
                continue
                
            if k in cleaned:
                # Prefer non-empty values over empty ones
                if not cleaned[k]["value"] and v:
                    cleaned[k]["value"] = v
            else:
                cleaned[k] = {
                    "value": v,
                    "source": "deterministic",
                    "confidence": "high" # default
                }
                
        # Validate values against regex and assign confidence
        for k, info in cleaned.items():
            val = info["value"]
            if not val:
                # Missing value for a schema field
                info["confidence"] = "needs_review"
                continue
                
            if k in field_regexes:
                if not field_regexes[k].match(val):
                    info["confidence"] = "needs_review"
                    
        return cleaned

    def get_cleaned_key_values(self, page) -> dict:
        """
        Extracts key-value pairs, cleans duplicates, validates against schema regex,
        and assigns confidence ratings.
        """
        pairs = self.extract_key_values(page)
        return self.clean_pairs(pairs)
