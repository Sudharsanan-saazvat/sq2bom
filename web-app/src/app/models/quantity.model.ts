export interface QuantityRequest {
  name: string;
  createdBy?: string;
}

export interface QuantityResponse {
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