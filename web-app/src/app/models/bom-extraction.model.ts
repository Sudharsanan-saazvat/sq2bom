export interface ExtractionResult {
  finalRecord: FinalRecord;
  classifications: Record<string, PageClassification>;
  rawPages: RawPage[];
  verification: VerificationReport;
  pipelineMeta: PipelineMetadata;
}

export interface FinalRecord {
  primaryIdentifier: string;
  metadata: ExtractedMetadata;
  metadataConflicts: MetadataConflict[];
  documentProfile: DocumentProfile;
  specifications: Record<string, SectionData>;
  specificationConflicts: SpecificationConflict[];
  summary: ExtractionSummary;
}

export interface ExtractedMetadata {
  jobNumber: string | null;
  unitTag: string | null;
  date: string | null;
  modelNumber: string | null;
  revision: string | null;
  pageLabel: string | null;
  persons: string[];
  organizations: string[];
  otherMetadata: OtherMetadataEntry[];
  projectName?: string | null;
  rep?: string | null;
  engineer?: string | null;
  contractor?: string | null;
}

export interface OtherMetadataEntry {
  label: string;
  value: string;
}

export interface MetadataConflict {
  field: string;
  values: { page: number; value: string }[];
}

export interface PageClassification {
  pageNumber: number;
  pageClass: string;
  subType: string | null;
  metrics: PageMetrics;
  shouldExtractFields: boolean;
  shouldSkip: boolean;
  pageType: string;
}

export interface PageMetrics {
  fieldLineRatio: number;
  bulletLineRatio: number;
  numericTokenRatio: number;
  columnCount: number;
  textDensity: number;
  headerFieldCount: number;
}

export interface RawPage {
  pageNumber: number;
  text: string;
}

export interface DocumentProfile {
  totalPages: number;
  pageClasses: Record<string, number[]>;
  extractablePages: number[];
  skippedPages: number[];
}

export interface SectionData {
  fields: Record<string, string>;
  duplicateFields: Record<string, string[]>;
  bulletItems: string[];
  notes: string[];
  sourcePages: number[];
  sourceColumns: number[];
}

export interface SpecificationConflict {
  section: string;
  field: string;
  existingValue: string;
  newValue: string;
  newValuePage: number;
  newValueColumn: number;
  values: { page: number; value: string }[];
}

export interface ExtractionSummary {
  totalSections: number;
  totalFields: number;
  totalBulletItems: number;
  totalNotes: number;
  sectionsWithConflicts: number;
  sectionsWithDuplicates: number;
  pagesProcessed: number;
  extractablePageCount: number;
}

export interface PipelineMetadata {
  totalPages: number;
  extractablePages: number;
  skippedPages: number;
  totalColumnsProcessed: number;
  totalSectionsFound: number;
}

export interface VerificationReport {
  verificationStatus: string;
  completenessEstimate: string;
  accuracyScore: string;
  missingFields: MissingField[];
  hallucinatedFields: HallucinatedField[];
  structuralWarnings: StructuralWarning[];
  duplicateFieldsSummary: Record<string, Record<string, string[]>>;
  unresolvedConflicts: SpecificationConflict[];
  recommendation: string;
}

export interface MissingField {
  page: number;
  label: string;
  value: string;
  closestMatch: string | null;
}

export interface HallucinatedField {
  section: string;
  label: string;
  value: string;
  searchAttempted: string;
}

export interface StructuralWarning {
  section: string;
  issue: string;
  fields?: number;
  notes?: number;
}