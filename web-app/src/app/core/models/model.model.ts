export interface ModelRequest {
  name:        string;
  seriesId:    string;
  requestedBy: string;
}

export interface ModelResponse {
  id:         string;
  name:       string;
  seriesId:   string;
  isActive:   boolean;
  isDeleted:  boolean;
  createdBy:  string;
  modifiedBy: string | null;
  createdOn:  string;
  modifiedOn: string | null;
}