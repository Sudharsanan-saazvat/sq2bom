export interface BomConfigRequest {
  componentId:  string;
  uom:          'FT' | 'EACH';
  quantity:     string;
  routingId:    string;
  requestedBy:  string;
}

export interface BomConfigResponse {
  id:          string;
  componentId: string;
  uom:         string;
  quantity:    string;
  routingId:   string;
  isActive:    boolean;
  isDeleted:   boolean;
  createdBy:   string;
  modifiedBy:  string | null;
  createdOn:   string;
  modifiedOn:  string | null;
}