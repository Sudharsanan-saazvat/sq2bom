export type TemplateStatus = 'active' | 'draft';

export interface TemplateSummary {
  id: string;
  name: string;
  documentType: string;
  status: TemplateStatus;
  version: number;
  description: string;
  isDefault: boolean;
  updatedAt: string;
  color: 'red' | 'blue' | 'green' | 'orange';
}

export interface TemplateField {
  id: string;
  name: string;
  dataType: 'Text' | 'date' | 'number';
  validation: 'Required' | 'Optional';
  sampleValue: string;
  confidence: number;
  color: 'green' | 'blue' | 'orange';
}

export interface TemplateDetails extends TemplateSummary {
  fields: TemplateField[];
  pdf: {
    fileName: string;
    pageCount: number;
  };
}
