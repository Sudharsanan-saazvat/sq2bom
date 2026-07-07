import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { LabelCreateRequest, LabelUpdateRequest, LabelResponse, LabelListResponse, AliasCreateRequest } from '../models/label.model';

@Injectable({ providedIn: 'root' })
export class LabelService extends ApiBaseService {
  private readonly endpoint = `${this.bomExtApi}/labels`;

  list(): Observable<LabelListResponse> {
    return this.get<LabelListResponse>(this.endpoint);
  }

  getById(id: string): Observable<LabelResponse> {
    return this.get<LabelResponse>(`${this.endpoint}/${id}`);
  }

  create(req: LabelCreateRequest): Observable<LabelResponse> {
    return this.post<LabelResponse>(this.endpoint, req);
  }

  update(id: string, req: LabelUpdateRequest): Observable<LabelResponse> {
    return this.put<LabelResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}`);
  }

  addAlias(id: string, req: AliasCreateRequest): Observable<LabelResponse> {
    return this.post<LabelResponse>(`${this.endpoint}/${id}/aliases`, req);
  }

  removeAlias(id: string, alias: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}/aliases/${encodeURIComponent(alias)}`);
  }
}