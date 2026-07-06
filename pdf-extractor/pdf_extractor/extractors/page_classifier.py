import os
import yaml
import fitz

class PageClassifier:
    """
    Classifies PDF pages into:
    - text_page: Contains extractable text layer with normal content.
    - diagram_page: CAD/diagram pages with high vector drawings and low text.
    - scanned_page: Low/no text and low/no drawings, implying image/scanned content.
    """
    def __init__(self, settings_path="pdf_extractor/config/settings.yaml"):
        # Resolve path relative to project root or workspace
        if not os.path.exists(settings_path):
            # Try finding config folder
            settings_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "pdf_extractor", "config", "settings.yaml")
        
        with open(settings_path, "r", encoding="utf-8") as f:
            self.settings = yaml.safe_load(f)
        
        config = self.settings.get("classification", {})
        self.min_words_for_text = config.get("min_words_for_text", 20)
        self.min_drawings_for_diagram = config.get("min_drawings_for_diagram", 100)
        self.max_drawings_for_text = config.get("max_drawings_for_text", 50)

    def classify_page(self, page) -> tuple[str, int, int]:
        """
        Classifies a single PyMuPDF page.
        Returns:
            Tuple of (classification_string, word_count, drawing_count)
        """
        text = page.get_text()
        words = text.split()
        word_count = len(words)
        
        drawings = page.get_drawings()
        drawing_count = len(drawings)
        
        if word_count == 0:
            if drawing_count >= self.min_drawings_for_diagram:
                return "diagram_page", word_count, drawing_count
            else:
                return "scanned_page", word_count, drawing_count
                
        if word_count < self.min_words_for_text:
            if drawing_count >= self.min_drawings_for_diagram:
                return "diagram_page", word_count, drawing_count
            else:
                return "scanned_page", word_count, drawing_count
        else:
            # Word count is high enough for text page
            # If drawing count is extremely high and word count is small, it could still be a diagram
            if drawing_count >= self.min_drawings_for_diagram and word_count < 50:
                return "diagram_page", word_count, drawing_count
            return "text_page", word_count, drawing_count

    def generate_manifest(self, pdf_path: str) -> list[dict]:
        """
        Generates a manifest dict list for the PDF pages.
        """
        doc = fitz.open(pdf_path)
        manifest = []
        for i, page in enumerate(doc):
            classification, word_count, drawing_count = self.classify_page(page)
            manifest.append({
                "page_number": i + 1,
                "classification": classification,
                "word_count": word_count,
                "drawing_count": drawing_count
            })
        return manifest
