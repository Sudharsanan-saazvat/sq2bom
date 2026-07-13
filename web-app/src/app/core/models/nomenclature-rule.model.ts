export interface NomenclatureRuleRequest {
  targetComponentType:  string;
  stringPatternFormula: string;
}

export interface NomenclatureRuleResponse {
  id:                   string;
  targetComponentType:  string;
  stringPatternFormula: string;
  isActive:             boolean;
  createdBy:            string;
  modifiedBy:           string | null;
  createdOn:            string;
  modifiedOn:           string | null;
}