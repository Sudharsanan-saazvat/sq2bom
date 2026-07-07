import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { BomGenerationRequest, BomGenerationResponseLine } from '../models/bom-generation.model';

@Injectable({ providedIn: 'root' })
export class BomGeneratorService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/bom-generator/resolve`;

  resolve(req: BomGenerationRequest): Observable<BomGenerationResponseLine[]> {
    return this.post<BomGenerationResponseLine[]>(this.endpoint, req);
  }
}