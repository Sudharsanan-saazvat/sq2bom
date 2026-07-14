export type DocumentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface PdfDocument {
  id:               number;
  templateId:       string;
  fileName:         string;
  fileSizeBytes:    number;
  fileSizeLabel:    string;
  storageKey:       string;
  fileUrl?:         string;
  status:           DocumentStatus;
  uploadTimestamp:  string;
  processedAt?:     string;
  reviewStatus?:    string;
  extractedData?:   any;
  manifest?:        any;
  schemaVersion?:   string;
  webhookUrl?:      string;
  lifecycle:        DocumentLifecycle[];
  templateName?:    string;
  totalPages?:      number;
  processingStartedAt?: string;
  processingCompletedAt?: string;
  errorMessage?:    string;
}

export interface DocumentLifecycle {
  id:          number;
  documentId:  number;
  eventType:   'UPLOADED' | 'PROCESSING_STARTED' | 'PROCESSING_COMPLETED' | 'PROCESSING_FAILED' | 'REPROCESSED' | 'DELETED';
  description: string;
  createdAt:   string;
}

export interface DocumentUploadRequest {
  templateId: string;
  file: File;
}

export interface DocumentUploadResponse {
  documentId: number;
  filename: string;
  status: DocumentStatus;
  message: string;
}