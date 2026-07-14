from pdf_extractor.pipeline import ExtractionPipeline


def test_pipeline_accepts_in_memory_schema(tmp_path):
    # Provide a minimal schema that TextExtractor will accept
    schema = {
        "fields": {
            "InvoiceNumber": {
                "aliases": ["Invoice #", "Inv#"],
                "validation_regex": "^INV-[0-9]+$"
            }
        }
    }

    # Create pipeline with in-memory schema
    pipeline = ExtractionPipeline(settings_path="pdf_extractor/config/settings.yaml", schema=schema)

    assert hasattr(pipeline, 'text_extractor')
    assert pipeline.text_extractor.schema is not None
    assert 'InvoiceNumber' in pipeline.text_extractor.schema.get('fields', {})
