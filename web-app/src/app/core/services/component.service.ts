import { Injectable }        from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { Observable }         from 'rxjs';
import { environment }        from '../../../environments/environment';
import {
  ComponentRequest,
  ComponentResponse
} from '../models/component.model';

@Injectable({ providedIn: 'root' })
export class ComponentService {

  private readonly apiUrl = `${environment.springApiUrl}/components`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<ComponentResponse[]> {
    return this.http.get<ComponentResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<ComponentResponse> {
    return this.http.get<ComponentResponse>(`${this.apiUrl}/${id}`);
  }

  getByCategory(categoryId: string): Observable<ComponentResponse[]> {
    return this.http.get<ComponentResponse[]>(
      `${this.apiUrl}/category/${categoryId}`
    );
  }

  create(request: ComponentRequest): Observable<ComponentResponse> {
    return this.http.post<ComponentResponse>(this.apiUrl, request);
  }

  update(id: string, request: ComponentRequest): Observable<ComponentResponse> {
    return this.http.put<ComponentResponse>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string, deletedBy: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}?deletedBy=${deletedBy}`
    );
  }
}