export interface CategoryRequest {
  name: string;
  description?: string;
  createdBy?: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}