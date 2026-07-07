export interface UnitFamilyRequest {
  modelId: string;
  sizeId: string;
  refrigerant: string;
  powerSupplyId: string;
  createdBy?: string;
}

export interface UnitFamilyResponse {
  id: string;
  modelId: string;
  sizeId: string;
  refrigerant: string;
  powerSupplyId: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}