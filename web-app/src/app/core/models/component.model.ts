export interface ComponentRequest {
  categoryId: string;
  name: string;
  requestedBy: string;
}

export interface ComponentResponse {
  id: string;
  categoryId: string;
  name: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}
