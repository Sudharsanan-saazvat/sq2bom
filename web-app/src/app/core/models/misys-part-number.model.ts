export interface MisysPartNumberRequest {
  name:        string;
  description: string;
  requestedBy: string;
}

export interface MisysPartNumberResponse {
  id:          string;
  name:        string;
  description: string;
  isActive:    boolean;
  isDeleted:   boolean;
  createdBy:   string;
  modifiedBy:  string | null;
  createdOn:   string;
  modifiedOn:  string | null;
}