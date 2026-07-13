export interface SizeRequest {
  name:        string;
  requestedBy: string;
}

export interface SizeResponse {
  id:         string;
  name:       string;
  isActive:   boolean;
  isDeleted:  boolean;
  createdBy:  string;
  modifiedBy: string | null;
  createdOn:  string;
  modifiedOn: string | null;
}