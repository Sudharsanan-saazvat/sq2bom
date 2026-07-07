import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { BomPatternRequest, BomPatternResponse } from '../models/bom-pattern.model';

@Injectable({ providedIn: 'root' })
export class BomPatternService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/bom-patterns`;

  getAll(): Observable<BomPatternResponse[]> {
    return this.get<BomPatternResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<BomPatternResponse> {
    return this.get<BomPatternResponse>(`${this.endpoint}/${id}`);
  }

  create(req: BomPatternRequest): Observable<BomPatternResponse> {
    return this.post<BomPatternResponse>(this.endpoint, req);
  }

  update(id: string, req: BomPatternRequest): Observable<BomPatternResponse> {
    return this.put<BomPatternResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}