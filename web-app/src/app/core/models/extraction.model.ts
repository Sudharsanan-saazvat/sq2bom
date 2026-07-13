export interface ExtractionResult {
  final_record:    FinalRecord;
  classifications: Record<string, PageClassification>;
  raw_pages:       RawPage[];
  verification:    VerificationResult;
  pipeline_meta:   PipelineMeta;
}

export interface FinalRecord {
  primary_identifier:      string;
  metadata:                ExtractionMetadata;
  metadata_conflicts:      any[];
  document_profile:        DocumentProfile;
  specifications:          Record<string, SpecSection>;
  specification_conflicts: any[];
  summary:                 ExtractionSummary;
}

export interface ExtractionMetadata {
  job_number:     string | null;
  unit_tag:       string | null;
  date:           string | null;
  model_number:   string | null;
  revision:       string | null;
  page_label:     string | null;
  persons:        string[];
  organizations:  string[];
  other_metadata: { label: string; value: string }[];
  project_name:   string | null;
  rep:            string | null;
  engineer:       string | null;
  contractor:     string | null;
}

export interface SpecSection {
  fields:           Record<string, string>;
  duplicate_fields: Record<string, string[]>;
  bullet_items:     string[];
  notes:            string[];
  source_pages:     number[];
  source_columns:   number[];
}

export interface DocumentProfile {
  total_pages:       number;
  page_classes:      Record<string, number[]>;
  extractable_pages: number[];
  skipped_pages:     number[];
}

export interface ExtractionSummary {
  total_sections:          number;
  total_fields:            number;
  total_bullet_items:      number;
  total_notes:             number;
  sections_with_conflicts: number;
  sections_with_duplicates: number;
  pages_processed:         number;
  extractable_page_count:  number;
}

export interface PageClassification {
  page_number:          number;
  page_class:           string;
  sub_type:             string | null;
  should_extract_fields: boolean;
  should_skip:          boolean;
  page_type:            string;
}

export interface RawPage {
  page_number: number;
  text:        string;
}

export interface VerificationResult {
  verification_status:    'PASS' | 'PASS_WITH_WARNINGS' | 'FAIL';
  completeness_estimate:  string;
  accuracy_score:         string;
  missing_fields:         any[];
  hallucinated_fields:    any[];
  structural_warnings:    any[];
  duplicate_fields_summary: Record<string, any>;
  unresolved_conflicts:   any[];
  recommendation:         string;
}

export interface PipelineMeta {
  total_pages:             number;
  extractable_pages:       number;
  skipped_pages:           number;
  total_columns_processed: number;
  total_sections_found:    number;
}