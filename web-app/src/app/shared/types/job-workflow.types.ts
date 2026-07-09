export type WorkflowStep = 'DETAILS' | 'PROCESSING' | 'EXTRACTION' | 'REVIEW' | 'BOM';
export type JobStatus = 'Draft' | 'Processing' | 'Review' | 'BOM Ready' | 'Completed' | 'Failed';

export interface CurrentUser {
  name: string;
  role: string;
  initials: string;
}