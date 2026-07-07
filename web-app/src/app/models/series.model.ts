export interface SeriesRequest {
  name: string;
  abbreviation: string;
  createdBy?: string;
}

export interface SeriesResponse {
  id: string;
  name: string;
  abbreviation: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}