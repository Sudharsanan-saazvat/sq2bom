export type JobStatus = 'Draft' | 'Processing' | 'Completed' | 'Failed';

export interface BomItem {
  id: string;
  slNo: number;
  partNumber: string;
  description: string;
  quantity: number;
  unit: string;
  material?: string;
  remarks?: string;
}

export interface ExtractedField {
  key: string;
  label: string;
  value: string;
  confidence: number; // 0-100
  status: 'valid' | 'warning' | 'error';
  isCustom?: boolean;
}

export interface JobHistoryEntry {
  id: string;
  action: string;
  by: string;
  at: Date;
  details?: string;
}

export interface Job {
  id: string;
  jobNumber: string;
  jobName: string;
  template: string;
  templateVersion: string;
  status: JobStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt?: Date;
  updatedBy?: string;
  pdfFileName?: string;
  pdfDocumentId?: number;
  pdfFileUrl?: string;
  extractedFields?: ExtractedField[];
  bomItems?: BomItem[];
  history?: JobHistoryEntry[];
  currentStep?: 1 | 2 | 3 | 4;
  extractionProgress?: number;
  confidenceScore?: number;
  reviewCompleted?: boolean;
  extractionStatus?: 'Idle' | 'Running' | 'Completed' | 'Failed';
}

export interface JobFilter {
  search?: string;
  status?: JobStatus | 'All';
  template?: string | 'All';
  dateFrom?: string;
  dateTo?: string;
}
