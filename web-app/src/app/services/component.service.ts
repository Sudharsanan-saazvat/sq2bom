import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { ComponentRequest, ComponentResponse } from '../models/component.model';

@Injectable({ providedIn: 'root' })
export class ComponentService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/components`;

  getAll(): Observable<ComponentResponse[]> {
    return this.get<ComponentResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<ComponentResponse> {
    return this.get<ComponentResponse>(`${this.endpoint}/${id}`);
  }

  create(req: ComponentRequest): Observable<ComponentResponse> {
    return this.post<ComponentResponse>(this.endpoint, req);
  }

  update(id: string, req: ComponentRequest): Observable<ComponentResponse> {
    return this.put<ComponentResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}