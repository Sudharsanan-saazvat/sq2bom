import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { BomConfigRequest, BomConfigResponse } from '../models/bom-config.model';

@Injectable({ providedIn: 'root' })
export class BomConfigService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/bom-configs`;

  getAll(): Observable<BomConfigResponse[]> {
    return this.get<BomConfigResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<BomConfigResponse> {
    return this.get<BomConfigResponse>(`${this.endpoint}/${id}`);
  }

  create(req: BomConfigRequest): Observable<BomConfigResponse> {
    return this.post<BomConfigResponse>(this.endpoint, req);
  }

  update(id: string, req: BomConfigRequest): Observable<BomConfigResponse> {
    return this.put<BomConfigResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}