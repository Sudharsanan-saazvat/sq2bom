export interface BomPatternRequest {
  unitFamilyId: string;
  bomConfigId: string;
  requestedBy?: string;
}

export interface BomPatternResponse {
  id: string;
  unitFamilyId: string;
  bomConfigId: string;
  misysPartNumberId: string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}