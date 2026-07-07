import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { SeriesRequest, SeriesResponse } from '../models/series.model';

@Injectable({ providedIn: 'root' })
export class SeriesService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/series`;

  getAll(): Observable<SeriesResponse[]> {
    return this.get<SeriesResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<SeriesResponse> {
    return this.get<SeriesResponse>(`${this.endpoint}/${id}`);
  }

  create(req: SeriesRequest): Observable<SeriesResponse> {
    return this.post<SeriesResponse>(this.endpoint, req);
  }

  update(id: string, req: SeriesRequest): Observable<SeriesResponse> {
    return this.put<SeriesResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}