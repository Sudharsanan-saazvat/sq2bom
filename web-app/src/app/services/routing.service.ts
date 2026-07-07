import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { RoutingRequest, RoutingResponse } from '../models/routing.model';

@Injectable({ providedIn: 'root' })
export class RoutingService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/routings`;

  getAll(): Observable<RoutingResponse[]> {
    return this.get<RoutingResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<RoutingResponse> {
    return this.get<RoutingResponse>(`${this.endpoint}/${id}`);
  }

  create(req: RoutingRequest): Observable<RoutingResponse> {
    return this.post<RoutingResponse>(this.endpoint, req);
  }

  update(id: string, req: RoutingRequest): Observable<RoutingResponse> {
    return this.put<RoutingResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}