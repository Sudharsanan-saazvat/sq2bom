export interface BomResolutionRequest {
  modelCode: string;
  compressorRla?: number | null;
  heaterKw?: number | null;
  heaterStages?: number | null;
  refrigerant?: string;
  activeFlags?: string[];
  orderQuantity?: number;
}

export interface BomResolutionComponentLine {
  category: string;
  componentName: string;
  partNumber: string;
  description: string | null;
  quantity: number;
  uom: string;
  routing: string;
  status: string;
}