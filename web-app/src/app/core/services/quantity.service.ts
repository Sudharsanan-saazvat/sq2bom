import { Injectable }       from '@angular/core';
import { HttpClient }        from '@angular/common/http';
import { Observable }        from 'rxjs';
import { environment }       from '../../../environments/environment';
import {
  QuantityRequest,
  QuantityResponse
} from '../models/quantity.model';

@Injectable({ providedIn: 'root' })
export class QuantityService {

  private readonly apiUrl = `${environment.springApiUrl}/quantities`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<QuantityResponse[]> {
    return this.http.get<QuantityResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<QuantityResponse> {
    return this.http.get<QuantityResponse>(`${this.apiUrl}/${id}`);
  }

  create(request: QuantityRequest): Observable<QuantityResponse> {
    return this.http.post<QuantityResponse>(this.apiUrl, request);
  }

  update(id: string, request: QuantityRequest): Observable<QuantityResponse> {
    return this.http.put<QuantityResponse>(
      `${this.apiUrl}/${id}`,
      request
    );
  }

  delete(id: string, deletedBy: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}?deletedBy=${deletedBy}`
    );
  }
}