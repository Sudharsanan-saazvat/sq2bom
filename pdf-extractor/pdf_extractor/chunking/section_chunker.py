import os
import json
import yaml
from pdf_extractor.extractors.layout_detector import LayoutDetector

class SectionChunker:
    def __init__(self, headers_path="pdf_extractor/config/section_headers.json", settings_path="pdf_extractor/config/settings.yaml"):
        # Resolve config paths
        if not os.path.exists(headers_path):
            headers_path = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
                "pdf_extractor", "config", "section_headers.json"
            )
        if not os.path.exists(settings_path):
            settings_path = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
                "pdf_extractor", "config", "settings.yaml"
            )
            
        with open(headers_path, "r", encoding="utf-8") as f:
            self.headers = json.load(f)
            
        self.layout_detector = LayoutDetector(settings_path=settings_path)

    def chunk_page_rows(self, rows: list[list[str]]) -> list[dict]:
        """
        Chunks page rows into sections bounded by known section headers.
        """
        chunks = []
        current_header = "General"
        current_rows = []
        
        for row in rows:
            row_text = " ".join(row).strip()
            
            # Check if this row is a known section header (case-insensitive)
            is_header = False
            matched_header = None
            for h in self.headers:
                if h.lower() == row_text.lower():
                    is_header = True
                    matched_header = h
                    break
                    
            if is_header:
                if current_rows:
                    chunks.append({
                        "header": current_header,
                        "rows": current_rows
                    })
                current_header = matched_header
                current_rows = []
            else:
                current_rows.append(row)
                
        if current_rows:
            chunks.append({
                "header": current_header,
                "rows": current_rows
            })
            
        return chunks

    def process_sections(self, page_rows: list[list[str]], text_extractor) -> dict:
        """
        Processes page rows into classified sections (kv_pairs or bullet_lists).
        """
        chunks = self.chunk_page_rows(page_rows)
        processed = {}
        
        for chunk in chunks:
            header = chunk["header"]
            rows = chunk["rows"]
            
            lines = [" ".join(r).strip() for r in rows if r]
            if not lines:
                continue
                
            if self.layout_detector.is_bullet_section(lines):
                # Extract bullet list
                items = self.layout_detector.extract_bullet_list(lines)
                processed[header] = {
                    "type": "bullet_list",
                    "value": items
                }
            else:
                # Extract key-value pairs from these rows
                kvs = text_extractor.extract_key_values_from_rows(rows)
                cleaned_kvs = text_extractor.clean_pairs(kvs)
                processed[header] = {
                    "type": "kv_pairs",
                    "value": cleaned_kvs
                }
                
        return processed
