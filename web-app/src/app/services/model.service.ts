import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { ModelRequest, ModelResponse } from '../models/model.model';

@Injectable({ providedIn: 'root' })
export class ModelService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/models`;

  getAll(): Observable<ModelResponse[]> {
    return this.get<ModelResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<ModelResponse> {
    return this.get<ModelResponse>(`${this.endpoint}/${id}`);
  }

  create(req: ModelRequest): Observable<ModelResponse> {
    return this.post<ModelResponse>(this.endpoint, req);
  }

  update(id: string, req: ModelRequest): Observable<ModelResponse> {
    return this.put<ModelResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}