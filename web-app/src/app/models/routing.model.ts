export interface RoutingRequest {
  name: string;
  createdBy?: string;
}

export interface RoutingResponse {
  id: string;
  name: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}