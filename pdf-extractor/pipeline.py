import os
import sys
import json
import time
import logging
import yaml
import fitz

# Ensure current folder is in path for relative imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from pdf_extractor.extractors.page_classifier import PageClassifier
from pdf_extractor.extractors.text_extractor import TextExtractor
from pdf_extractor.extractors.table_extractor import TableExtractor
from pdf_extractor.extractors.ocr_extractor import OCRExtractor

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class ExtractionPipeline:
    def __init__(self, settings_path="pdf_extractor/config/settings.yaml", schema=None):
        self.settings_path = settings_path
        with open(settings_path, "r", encoding="utf-8") as f:
            self.settings = yaml.safe_load(f)
            
        self.paths = self.settings.get("paths", {})
        self.input_pdf = self.paths.get("input_pdf", "tests/sample_pdfs/sales_quote.pdf")
        self.output_dir = self.paths.get("output_dir", "output")
        self.manifest_file = self.paths.get("manifest_file", "output/page_manifest.json")
        self.extracted_data_file = self.paths.get("extracted_data_file", "output/extracted_data.json")
        
        # Instantiate extractors
        self.classifier = PageClassifier(settings_path=self.settings_path)
        # Pass optional in-memory schema to TextExtractor
        self.text_extractor = TextExtractor(settings_path=self.settings_path, schema=schema)
        self.table_extractor = TableExtractor(settings_path=self.settings_path)
        self.ocr_extractor = OCRExtractor(settings_path=self.settings_path)
        
        from pdf_extractor.chunking.section_chunker import SectionChunker
        self.chunker = SectionChunker(settings_path=self.settings_path)

        os.makedirs(self.output_dir, exist_ok=True)

    def run(self) -> dict:
        start_time = time.time()
        logger.info(f"Starting extraction pipeline for: {self.input_pdf}")
        
        # Phase 1: Classification
        logger.info("Phase 1: Generating page manifest and classifying pages...")
        manifest = self.classifier.generate_manifest(self.input_pdf)
        
        # Save page manifest
        with open(self.manifest_file, "w") as f:
            json.dump(manifest, f, indent=2)
        logger.info(f"Page manifest written to {self.manifest_file}")
        
        # Phase 2: Extraction
        logger.info("Phase 2: Running deterministic extraction...")
        doc = fitz.open(self.input_pdf)
        
        all_extracted_data = {
            "metadata": {
                "source_file": os.path.basename(self.input_pdf),
                "extraction_timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "total_pages": len(doc)
            },
            "pages": []
        }
        
        for item in manifest:
            page_num = item["page_number"]
            classification = item["classification"]
            logger.info(f"Processing Page {page_num} ({classification})...")
            
            page_data = {
                "page_number": page_num,
                "classification": classification,
                "extracted_fields": {}
            }
            
            if classification == "text_page":
                # Extract rows
                rows = self.text_extractor.extract_rows(doc[page_num - 1])
                
                # Run section-based chunking & layout classification
                sections = self.chunker.process_sections(rows, self.text_extractor)
                page_data["sections"] = sections
                
                # Merge all kv_pairs sections into extracted_fields
                kvs = {}
                for sec_name, sec_data in sections.items():
                    if sec_data["type"] == "kv_pairs":
                        kvs.update(sec_data["value"])
                page_data["extracted_fields"] = kvs
                
                logger.info(f"Extracted {len(sections)} sections and {len(kvs)} deterministic fields from Page {page_num}")
                
                # Check for tables if table-like heuristic matches
                if self.table_extractor.is_table_like(self.input_pdf, page_num):
                    logger.info(f"Tabular structure detected on Page {page_num}. Extracting tables...")
                    tables = self.table_extractor.extract_tables(self.input_pdf, page_num)
                    page_data["tables"] = tables
                    logger.info(f"Extracted {len(tables)} tables from Page {page_num}")
                    
            elif classification == "scanned_page":
                logger.info(f"Page {page_num} is classified as scanned. Running OCR fallback...")
                ocr_text = self.ocr_extractor.extract_text_via_ocr(self.input_pdf, page_num)
                page_data["ocr_raw_text"] = ocr_text
                # In scanned page, we would normally run text_extractor or pass to LLM
                # For Phase 2 we just log the OCR success
                if ocr_text:
                    logger.info(f"OCR extracted {len(ocr_text)} characters from Page {page_num}")
                else:
                    logger.warning(f"OCR returned empty text for Page {page_num}")
                    
            elif classification == "diagram_page":
                logger.info(f"Page {page_num} is a diagram/CAD page. Skipping text extraction.")
                
            all_extracted_data["pages"].append(page_data)
            
        # Export final output
        with open(self.extracted_data_file, "w") as f:
            json.dump(all_extracted_data, f, indent=2)
        logger.info(f"Extracted data successfully written to {self.extracted_data_file}")
        
        elapsed = time.time() - start_time
        logger.info(f"Pipeline completed in {elapsed:.2f} seconds.")
        return all_extracted_data

if __name__ == "__main__":
    pipeline = ExtractionPipeline()
    pipeline.run()
