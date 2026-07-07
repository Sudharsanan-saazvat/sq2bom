import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { NomenclatureRuleRequest, NomenclatureRuleResponse } from '../models/nomenclature-rule.model';

@Injectable({ providedIn: 'root' })
export class NomenclatureRuleService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/nomenclature-rules`;

  getAll(): Observable<NomenclatureRuleResponse[]> {
    return this.get<NomenclatureRuleResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<NomenclatureRuleResponse> {
    return this.get<NomenclatureRuleResponse>(`${this.endpoint}/${id}`);
  }

  create(req: NomenclatureRuleRequest): Observable<NomenclatureRuleResponse> {
    return this.post<NomenclatureRuleResponse>(this.endpoint, req);
  }

  update(id: string, req: NomenclatureRuleRequest): Observable<NomenclatureRuleResponse> {
    return this.put<NomenclatureRuleResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}