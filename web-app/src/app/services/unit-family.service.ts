import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { UnitFamilyRequest, UnitFamilyResponse } from '../models/unit-family.model';

@Injectable({ providedIn: 'root' })
export class UnitFamilyService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/unit-families`;

  getAll(): Observable<UnitFamilyResponse[]> {
    return this.get<UnitFamilyResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<UnitFamilyResponse> {
    return this.get<UnitFamilyResponse>(`${this.endpoint}/${id}`);
  }

  create(req: UnitFamilyRequest): Observable<UnitFamilyResponse> {
    return this.post<UnitFamilyResponse>(this.endpoint, req);
  }

  update(id: string, req: UnitFamilyRequest): Observable<UnitFamilyResponse> {
    return this.put<UnitFamilyResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}