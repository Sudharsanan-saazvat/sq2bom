export interface QuantityRequest {
  name:        string;
  requestedBy: string;
}

export interface QuantityResponse {
  id:         string;
  name:       string;
  isActive:   boolean;
  isDeleted:  boolean;
  createdBy:  string;
  modifiedBy: string | null;
  createdOn:  string;
  modifiedOn: string | null;
}