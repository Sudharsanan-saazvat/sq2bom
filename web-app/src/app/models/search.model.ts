export interface SearchRequest {
  labelIds?: string[];
  extractionResult?: Record<string, unknown>;
}

export interface SearchMatch {
  section: string;
  fieldLabel: string;
  fieldValue: string;
  matchScore: number;
  matchType: string | null;
  matchedVia: string | null;
  sourcePages: number[];
}

export interface SearchLabelResult {
  label: string;
  category: string | null;
  found: boolean;
  bestMatch: SearchMatch | null;
  allMatches: SearchMatch[];
  matchCount: number;
}

export interface SearchResponse {
  searchLabelsUsed: number;
  results: Record<string, SearchLabelResult>;
  foundCount: number;
  notFoundLabels: string[];
  searchSummary: {
    totalLabelsSearched: number;
    totalMatchesFound: number;
    avgMatchScore: number;
  };
}

export interface SearchExportRow {
  label: string;
  category: string;
  found: boolean;
  value: string | null;
  section: string | null;
  matchScore: number | null;
  sourcePages: number[] | null;
}