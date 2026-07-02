// ─────────────────────────────────────────────────────────────────────────────
// template.model.ts
// ─────────────────────────────────────────────────────────────────────────────

export type DocumentType   = 'Service Quote' | 'Sales Quote' | 'Submittal Sheet' | 'BOM' | 'Quotation';
export type FieldDataType  = 'Text' | 'Date' | 'Number';
export type ValidationRule = 'Required' | 'Optional';
export type TemplateStatus = 'ACTIVE' | 'DRAFT' | 'ARCHIVED';

export interface TemplateField {
  id:         string;
  name:       string;
  dataType:   FieldDataType;
  validation: ValidationRule;
  order:      number;
  page:       number;
  color:      string;

  // Screen-space % coords (relative to rendered .page element at current zoom)
  // Used to position overlay boxes on screen
  x:      number;
  y:      number;
  width:  number;
  height: number;

  // PDF-space % coords (relative to natural PDF page dimensions in pt, zoom-independent)
  // Stored for backend re-extraction via Apache PDFBox if needed
  pdfX?:      number;
  pdfY?:      number;
  pdfWidth?:  number;
  pdfHeight?: number;

  // Text extracted from the drawn region
  extractedKey?:   string;   // auto-detected label from the left column
  extractedValue?: string;   // text found inside the drawn box
  sampleValue?:    string;   // shown in Field Configuration tab

  // Optional extraction metadata used by the template service and UI
  extractionType?: string;
  confidence?: number;
}

export interface DocTemplate {
  id:            string;
  name:          string;
  description:   string;
  documentType:  DocumentType;
  version:       number;
  isDefault:     boolean;
  status:        TemplateStatus;
  fileName?:     string;
  fileSizeLabel?: string;
  fileUrl?:      string;
  updatedAt:     string;
  fields:        TemplateField[];
}
