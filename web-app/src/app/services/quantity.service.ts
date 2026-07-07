import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { QuantityRequest, QuantityResponse } from '../models/quantity.model';

@Injectable({ providedIn: 'root' })
export class QuantityService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/quantities`;

  getAll(): Observable<QuantityResponse[]> {
    return this.get<QuantityResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<QuantityResponse> {
    return this.get<QuantityResponse>(`${this.endpoint}/${id}`);
  }

  create(req: QuantityRequest): Observable<QuantityResponse> {
    return this.post<QuantityResponse>(this.endpoint, req);
  }

  update(id: string, req: QuantityRequest): Observable<QuantityResponse> {
    return this.put<QuantityResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}