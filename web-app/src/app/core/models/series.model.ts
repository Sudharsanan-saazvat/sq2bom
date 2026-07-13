export interface SeriesRequest {
  name:         string;
  abbreviation: string;
  requestedBy:  string;
}

export interface SeriesResponse {
  id:           string;
  name:         string;
  abbreviation: string;
  isActive:     boolean;
  isDeleted:    boolean;
  createdBy:    string;
  modifiedBy:   string | null;
  deletedBy:    string | null;
  createdOn:    string;
  modifiedOn:   string | null;
  deletedOn:    string | null;
}