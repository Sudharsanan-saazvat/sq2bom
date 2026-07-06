import os
import yaml
import pdfplumber

class TableExtractor:
    """
    Extracts tabular data from PDF pages using pdfplumber.
    Determines if pages are table-like based on configurable thresholds.
    """
    def __init__(self, settings_path="pdf_extractor/config/settings.yaml"):
        # Resolve path relative to project root or workspace
        if not os.path.exists(settings_path):
            settings_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "pdf_extractor", "config", "settings.yaml")
        
        with open(settings_path, "r", encoding="utf-8") as f:
            self.settings = yaml.safe_load(f)
        
        config = self.settings.get("table_detection", {})
        self.min_table_rows = config.get("min_table_rows", 3)
        self.min_table_cols = config.get("min_table_cols", 2)
        
    def is_table_like(self, pdf_path: str, page_number: int) -> bool:
        """
        Applies a heuristic to check if a page has tabular structures.
        """
        try:
            with pdfplumber.open(pdf_path) as pdf:
                if page_number > len(pdf.pages):
                    return False
                page = pdf.pages[page_number - 1]
                tables = page.find_tables()
                for table in tables:
                    # Check dimensions of the table
                    row_count = len(table.rows)
                    col_count = len(table.rows[0].cells) if row_count > 0 else 0
                    if row_count >= self.min_table_rows and col_count >= self.min_table_cols:
                        return True
        except Exception:
            pass
        return False

    def extract_tables(self, pdf_path: str, page_number: int) -> list[list[list[str]]]:
        """
        Extracts tables as list of lists of strings from the page.
        """
        extracted_tables = []
        try:
            with pdfplumber.open(pdf_path) as pdf:
                if page_number > len(pdf.pages):
                    return []
                page = pdf.pages[page_number - 1]
                raw_tables = page.extract_tables()
                for table in raw_tables:
                    cleaned_table = []
                    for row in table:
                        cleaned_row = [str(cell).strip() if cell is not None else "" for cell in row]
                        # Keep row if it contains at least one non-empty cell
                        if any(cell != "" for cell in cleaned_row):
                            cleaned_table.append(cleaned_row)
                    if len(cleaned_table) >= self.min_table_rows:
                        extracted_tables.append(cleaned_table)
        except Exception:
            pass
        return extracted_tables
