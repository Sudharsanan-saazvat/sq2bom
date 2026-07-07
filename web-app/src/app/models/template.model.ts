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
  x:      number;
  y:      number;
  width:  number;
  height: number;
  pdfX?:      number;
  pdfY?:      number;
  pdfWidth?:  number;
  pdfHeight?: number;
  pxLeft?:   number;
  pxTop?:    number;
  pxWidth?:  number;
  pxHeight?: number;
  extractedKey?:   string;
  extractedValue?: string;
  sampleValue?:    string;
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