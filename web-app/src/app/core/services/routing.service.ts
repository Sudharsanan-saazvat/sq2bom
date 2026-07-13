import { Injectable }        from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { Observable }         from 'rxjs';
import { environment }        from '../../../environments/environment';
import {
  RoutingRequest,
  RoutingResponse
} from '../models/routing.model';

@Injectable({ providedIn: 'root' })
export class RoutingService {

  private readonly apiUrl = `${environment.springApiUrl}/routings`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<RoutingResponse[]> {
    return this.http.get<RoutingResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<RoutingResponse> {
    return this.http.get<RoutingResponse>(`${this.apiUrl}/${id}`);
  }

  create(request: RoutingRequest): Observable<RoutingResponse> {
    return this.http.post<RoutingResponse>(this.apiUrl, request);
  }

  update(id: string, request: RoutingRequest): Observable<RoutingResponse> {
    return this.http.put<RoutingResponse>(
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