export interface ExtractedField {
  value: string;
  source: string;
  confidence: string;
}

export interface ExtractedSection {
  type: 'kv_pairs' | 'bullet_list';
  value: Record<string, ExtractedField> | string[];
}

export interface PageExtraction {
  page_number: number;
  classification: string;
  extracted_fields: Record<string, ExtractedField>;
  sections: Record<string, ExtractedSection>;
  tables?: string[][];
}

export interface ExtractionMetadata {
  source_file: string;
  extraction_timestamp: string;
  total_pages: number;
}

export interface ExtractionResult {
  metadata: ExtractionMetadata;
  pages: PageExtraction[];
}

export interface MappedField {
  templateFieldId: string;
  templateFieldName: string;
  extractedKey: string;
  extractedValue: string;
  confidence: string;
  source: string;
  matchFound: boolean;
}

export interface ExtractionMapping {
  documentId: number;
  templateId: string;
  templateName: string;
  fields: MappedField[];
  totalPages: number;
  extractionTimestamp: string;
}