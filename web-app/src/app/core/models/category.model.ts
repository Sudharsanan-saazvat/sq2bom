export interface CategoryRequest {
  name:        string;
  description: string;
  requestedBy: string;
}

export interface CategoryResponse {
  id:          string;
  name:        string;
  description: string;
  isActive:    boolean;
  isDeleted:   boolean;
  createdBy:   string;
  modifiedBy:  string | null;
  deletedBy:   string | null;
  createdOn:   string;
  modifiedOn:  string | null;
  deletedOn:   string | null;
}