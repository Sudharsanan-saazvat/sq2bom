import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { CategoryRequest, CategoryResponse } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/categories`;

  getAll(): Observable<CategoryResponse[]> {
    return this.get<CategoryResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<CategoryResponse> {
    return this.get<CategoryResponse>(`${this.endpoint}/${id}`);
  }

  create(req: CategoryRequest): Observable<CategoryResponse> {
    return this.post<CategoryResponse>(this.endpoint, req);
  }

  update(id: string, req: CategoryRequest): Observable<CategoryResponse> {
    return this.put<CategoryResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}