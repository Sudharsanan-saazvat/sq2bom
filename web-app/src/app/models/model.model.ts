export interface ModelRequest {
  name: string;
  seriesId: string;
  createdBy?: string;
}

export interface ModelResponse {
  id: string;
  name: string;
  seriesId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}