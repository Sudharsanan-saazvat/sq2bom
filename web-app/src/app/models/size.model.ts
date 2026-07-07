export interface SizeRequest {
  name: string;
  createdBy?: string;
}

export interface SizeResponse {
  id: string;
  name: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}