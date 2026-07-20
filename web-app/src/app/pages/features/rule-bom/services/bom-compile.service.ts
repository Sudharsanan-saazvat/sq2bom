import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface BomCompileRequest {
  jobNumber?: string;
  unitTag?: string;
  modelNumber?: string;
  coolingConfiguration?: string;
  coolingCapacity?: string;
  coolingCapacityControl?: string;
  mainPower?: string;
  unitMountedHeatType?: string;
  humidification?: string;
  headPressureControl?: string;
  control?: string;
  bms?: string;
  additionalOutputs?: string;
  additionalInputs?: string;
  remoteSensors?: string;
  ahuMainPowerOptions?: string;
  unitMountedCondensatePump?: string;
  filterOptions?: string;
  refrigerantType?: string;
  airHandlingAirPattern?: string;
  pipingConnectionLocation?: string;
  supplyAirPlenums?: string;
  floorStands?: string;
  airHandlingSectionVibrationIsolators?: string;
  compressorSoundJackets?: string;
  waterLeakDetectors?: string;
  spareFilters?: string;
  chilledWaterControlValve?: string;
  dualCoolFreeCool?: string;
  fanType?: string;
  lifeSafetyOptions?: string;
  electricalData?: Record<string, any>;
}

export interface BomCompileLine {
  bomPatternId: string;
  componentName: string;
  category: string;
  quantity: string;
  routing: string;
  misysPartId: string;
  misysPartNumber: string;
  misysDescription: string;
}

export interface BomCompileResponse {
  status: string;
  message?: string;
  unitFamilyContext?: {
    unitFamilyId: string;
    modelName: string;
    sizeName: string;
    powerSupplyName: string;
    searchedCriteria: { tonnageSize: string; voltagePhase: string; refrigerant: string };
  };
  resolvedDatabaseBom: BomCompileLine[];
}

@Injectable({ providedIn: 'root' })
export class BomCompileService {
  private http = inject(HttpClient);

  compile(data: BomCompileRequest): Observable<BomCompileResponse> {
    return this.http.post<BomCompileResponse>('/api/bom-compile', data);
  }

  uploadPdf(file: File): Observable<BomCompileResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<BomCompileResponse>('/api/bom-compile/upload-pdf', form);
  }
}
