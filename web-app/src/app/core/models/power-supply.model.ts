export interface PowerSupplyRequest {
  name:        string;
  requestedBy: string;
}

export interface PowerSupplyResponse {
  id:         string;
  name:       string;
  isActive:   boolean;
  isDeleted:  boolean;
  createdBy:  string;
  modifiedBy: string | null;
  createdOn:  string;
  modifiedOn: string | null;
}