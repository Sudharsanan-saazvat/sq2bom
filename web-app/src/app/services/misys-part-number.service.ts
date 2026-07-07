import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { MisysPartNumberRequest, MisysPartNumberResponse } from '../models/misys-part-number.model';

@Injectable({ providedIn: 'root' })
export class MisysPartNumberService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/misys-part-numbers`;

  getAll(): Observable<MisysPartNumberResponse[]> {
    return this.get<MisysPartNumberResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<MisysPartNumberResponse> {
    return this.get<MisysPartNumberResponse>(`${this.endpoint}/${id}`);
  }

  create(req: MisysPartNumberRequest): Observable<MisysPartNumberResponse> {
    return this.post<MisysPartNumberResponse>(this.endpoint, req);
  }

  update(id: string, req: MisysPartNumberRequest): Observable<MisysPartNumberResponse> {
    return this.put<MisysPartNumberResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}