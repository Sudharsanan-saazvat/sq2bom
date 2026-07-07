export interface LabelCreateRequest {
  label: string;
  aliases?: string[];
  category?: string;
  matchStrategy?: 'exact' | 'fuzzy' | 'contains';
  caseSensitive?: boolean;
}

export interface LabelUpdateRequest {
  label?: string;
  aliases?: string[];
  category?: string;
  matchStrategy?: string;
  caseSensitive?: boolean;
}

export interface LabelResponse {
  id: string;
  label: string;
  aliases: string[];
  category: string | null;
  matchStrategy: string;
  caseSensitive: boolean;
  createdAt: string;
}

export interface LabelListResponse {
  labels: LabelResponse[];
  categories: string[];
}

export interface AliasCreateRequest {
  alias: string;
}