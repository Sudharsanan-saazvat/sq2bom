import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { SizeRequest, SizeResponse } from '../models/size.model';

@Injectable({ providedIn: 'root' })
export class SizeService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/sizes`;

  getAll(): Observable<SizeResponse[]> {
    return this.get<SizeResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<SizeResponse> {
    return this.get<SizeResponse>(`${this.endpoint}/${id}`);
  }

  create(req: SizeRequest): Observable<SizeResponse> {
    return this.post<SizeResponse>(this.endpoint, req);
  }

  update(id: string, req: SizeRequest): Observable<SizeResponse> {
    return this.put<SizeResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}