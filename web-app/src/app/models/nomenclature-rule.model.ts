export interface NomenclatureRuleRequest {
  targetComponentType: string;
  stringPatternFormula: string;
}

export interface NomenclatureRuleResponse {
  id: string;
  targetComponentType: string;
  stringPatternFormula: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy: string | null;
  modifiedBy: string | null;
  deletedBy: string | null;
  createdOn: string | null;
  modifiedOn: string | null;
  deletedOn: string | null;
}