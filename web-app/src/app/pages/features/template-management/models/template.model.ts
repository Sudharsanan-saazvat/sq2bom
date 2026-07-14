// ─────────────────────────────────────────────────────────────────────────────
// template.model.ts — Consolidated (no duplicate interfaces)
// ─────────────────────────────────────────────────────────────────────────────

export type DocumentType   = 'Service Quote' | 'Sales Quote' | 'Submittal Sheet' | 'BOM' | 'Quotation';
export type FieldDataType  = 'Text' | 'Date' | 'Number';
export type ValidationRule = 'Required' | 'Optional';
export type TemplateStatus = 'ACTIVE' | 'DRAFT' | 'ARCHIVED';

export interface TemplateField {
  id:         string;
  templateId?: string;
  fieldName?:  string;
  fieldLabel?: string;
  fieldType?:  FieldDataType;
  pageNumber?: number;
  isRequired?: boolean;
  sortOrder?:  number;
  name:       string;
  color:      string;
  order:      number;
  page:       number;
  dataType:   FieldDataType;
  validation: ValidationRule;

  // Screen-space % coords (relative to rendered .page element at current zoom)
  x:      number;
  y:      number;
  width:  number;
  height: number;

  // PDF-space % coords (relative to natural PDF page dimensions in pt, zoom-independent)
  pdfX?:      number;
  pdfY?:      number;
  pdfWidth?:  number;
  pdfHeight?: number;

  // Text extracted from the drawn region
  extractedKey?:   string;
  extractedValue?: string;
  sampleValue?:    string;

  extractionType?: string;
  confidence?: number;
}

export interface DocTemplate {
  id:            string;
  name:          string;
  description?:   string;
  documentType:  DocumentType;
  version:       number;
  isDefault:     boolean;
  status:        TemplateStatus;
  fileName?:     string;
  fileSizeLabel?: string;
  fileUrl?:      string;
  samplePdfId?:   number;
  samplePdfUrl?:  string;
  fieldSchemaVersion?: string;
  extractionConfig?: {
    pageNumber: number;
    coordinateSystem: 'PERCENT' | 'POINTS';
    ocrEnabled: boolean;
    confidenceThreshold: number;
  };
  updatedAt:     string;
  fields:        TemplateField[];
}

export interface ExtractionFieldResult {
  id:                    string;
  extractionResultId:    string;
  templateFieldId:       string;
  fieldName:             string;
  extractedValue:        string;
  confidenceScore?:      number;
  source:                'DETERMINISTIC' | 'LLM_FALLBACK' | 'MANUAL';
  needsReview:           boolean;
  reviewedValue?:        string;
  reviewedBy?:           string;
  reviewedAt?:           string;
}

export interface ExtractionResult {
  id:                    string;
  templateId:            string;
  documentId:            string;
  fields:                ExtractionFieldResult[];
  overallConfidence?:    number;
  fieldsExtracted:       number;
  fieldsReviewed:        number;
  reviewStatus:          'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewedBy?:           string;
  reviewedAt?:           string;
  exportedAt?:           string;
  createdAt:             string;
}
