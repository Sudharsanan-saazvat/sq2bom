export interface BomConfigRequest {
  componentId: string;
  uom: string;
  quantityId?: string;
  routingId: string;
  createdBy?: string;
}

export interface BomConfigResponse {
  id: string;
  componentId: string;
  uom: string;
  quantityId: string | null;
  routingId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}