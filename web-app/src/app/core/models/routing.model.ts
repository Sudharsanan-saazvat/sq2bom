export interface RoutingRequest {
  name:        string;
  requestedBy: string;
}

export interface RoutingResponse {
  id:         string;
  name:       string;
  isActive:   boolean;
  isDeleted:  boolean;
  createdBy:  string;
  modifiedBy: string | null;
  createdOn:  string;
  modifiedOn: string | null;
}