import os
import yaml
import pytesseract
from pdf2image import convert_from_path

class OCRExtractor:
    """
    OCR extractor fallback for scanned PDF pages.
    Converts PDF page to image and runs Tesseract OCR.
    """
    def __init__(self, settings_path="pdf_extractor/config/settings.yaml"):
        # Resolve path relative to project root or workspace
        if not os.path.exists(settings_path):
            settings_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "pdf_extractor", "config", "settings.yaml")
        
        with open(settings_path, "r", encoding="utf-8") as f:
            self.settings = yaml.safe_load(f)
        
        ocr_config = self.settings.get("ocr", {})
        self.tesseract_cmd = ocr_config.get("tesseract_cmd")
        self.poppler_path = ocr_config.get("poppler_path")
        self.dpi = ocr_config.get("dpi", 150)
        
        # Configure Tesseract path if available and valid
        if self.tesseract_cmd and os.path.exists(self.tesseract_cmd):
            pytesseract.pytesseract.tesseract_cmd = self.tesseract_cmd

    def extract_text_via_ocr(self, pdf_path: str, page_number: int) -> str:
        """
        Runs OCR on a scanned page and returns extracted text.
        """
        try:
            # Check poppler path configuration
            kwargs = {}
            if self.poppler_path and os.path.exists(self.poppler_path):
                kwargs["poppler_path"] = self.poppler_path
            
            images = convert_from_path(
                pdf_path,
                dpi=self.dpi,
                first_page=page_number,
                last_page=page_number,
                **kwargs
            )
            if not images:
                return ""
            
            # Run OCR on the first page image
            text = pytesseract.image_to_string(images[0])
            return text
        except Exception as e:
            # Graceful fallback: print error and return empty string
            print(f"[OCR Error] Failed to OCR page {page_number}: {e}")
            return ""
