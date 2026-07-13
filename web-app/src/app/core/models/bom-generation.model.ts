export interface BomGenerationRequest {
  modelCode:     string;
  compressorRla: number | null;
  heaterKw:      number | null;
  heaterStages:  number | null;
  refrigerant:   string | null;
  activeFlags:   string[];
  orderQuantity: number;
}

export interface BomResponseLine {
  category:      string;
  componentName: string;
  partNumber:    string;
  description:   string | null;
  quantity:      number;
  uom:           string;
  routing:       string;
  status:        'VERIFIED' | 'UNVERIFIED_INVENTORY_ALERT';
}