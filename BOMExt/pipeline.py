import pdfplumber
import pdf_utils
import column_detector
import page_classifier
import field_parser
import metadata_extractor
import section_merger
import assembler
import verifier

def run_pipeline(pdf_path: str) -> dict:
    # STEP 1 — Extract raw pages
    raw_pages = pdf_utils.extract_page_text(pdf_path)
    
    # STEP 2 — Per page processing
    classifications = {}
    metadata_dict = {}
    page_widths = {}
    words_by_page = {}
    
    with pdfplumber.open(pdf_path) as pdf:
        for page_data in raw_pages:
            pn = page_data["page_number"]
            pdf_page = pdf.pages[pn - 1]
            page_width = float(pdf_page.width)
            page_height = float(pdf_page.height)
            
            words = pdf_utils.extract_words_with_positions(pdf_path, pn)
            
            classification = page_classifier.classify_page(
                pn, page_data["text"], words, page_width, page_height
            )
            classifications[pn] = classification
            
            metadata = metadata_extractor.extract_metadata(
                pn, page_data["text"], words
            )
            metadata_dict[pn] = metadata
            
            page_widths[pn] = page_width
            words_by_page[pn] = words

    # STEP 3 — Field extraction
    section_results = []
    total_columns_processed = 0
    extractable_count = 0
    skipped_count = 0
    
    for page_data in raw_pages:
        pn = page_data["page_number"]
        clf = classifications[pn]
        
        if clf.get("should_skip", False):
            skipped_count += 1
            
        if clf.get("should_extract_fields", True):
            extractable_count += 1
            words = words_by_page[pn]
            p_width = page_widths[pn]
            
            if clf.get("sub_type") == "single_column_table":
                columns = [{"column_index": 0, "x_start": 0.0, "x_end": float(p_width)}]
            else:
                body_words = [w for w in words if 120.0 <= w['top'] <= 700.0]
                if not body_words:
                    body_words = words
                adaptive_gap = column_detector.adaptive_min_gap(body_words)
                columns = column_detector.detect_columns(body_words, p_width, min_gap=adaptive_gap)
            col_word_map = column_detector.assign_words_to_columns(words, columns)
            
            for col_idx, col_words in col_word_map.items():
                lines = column_detector.words_to_lines(col_words)
                if not any(l.strip() for l in lines):
                    continue
                    
                total_columns_processed += 1
                
                sections = field_parser.parse_column_text(
                    lines,
                    column_index=col_idx,
                    page_number=pn
                )
                
                section_results.append({
                    "page_number": pn,
                    "column_index": col_idx,
                    "sections": sections
                })

    # STEP 4 — Merge all sections
    merged = section_merger.merge_sections(section_results)

    # STEP 5 — Assemble final record
    final_record = assembler.assemble_final_record(
        metadata_list=list(metadata_dict.values()),
        merged_sections=merged,
        classifications=classifications,
        pages_processed=len(raw_pages)
    )

    # STEP 6 — Verify
    verification = verifier.verify_extraction(
        final_record, raw_pages, classifications
    )

    return {
        "final_record": final_record,
        "classifications": classifications,
        "raw_pages": raw_pages,
        "verification": verification,
        "pipeline_meta": {
            "total_pages": len(raw_pages),
            "extractable_pages": extractable_count,
            "skipped_pages": skipped_count,
            "total_columns_processed": total_columns_processed,
            "total_sections_found": merged["section_stats"]["total_sections"]
        }
    }
    