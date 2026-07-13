import { Injectable }      from '@angular/core';
import { HttpClient }       from '@angular/common/http';
import { Observable }       from 'rxjs';
import { environment }      from '../../../environments/environment';
import {
  ModelRequest,
  ModelResponse
} from '../models/model.model';

@Injectable({ providedIn: 'root' })
export class ModelService {

  private readonly apiUrl = `${environment.springApiUrl}/models`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<ModelResponse[]> {
    return this.http.get<ModelResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<ModelResponse> {
    return this.http.get<ModelResponse>(`${this.apiUrl}/${id}`);
  }

  create(request: ModelRequest): Observable<ModelResponse> {
    return this.http.post<ModelResponse>(this.apiUrl, request);
  }

  update(id: string, request: ModelRequest): Observable<ModelResponse> {
    return this.http.put<ModelResponse>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string, deletedBy: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}?deletedBy=${deletedBy}`
    );
  }
}