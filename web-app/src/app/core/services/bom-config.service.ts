import { Injectable }       from '@angular/core';
import { HttpClient }        from '@angular/common/http';
import { Observable }        from 'rxjs';
import { environment }       from '../../../environments/environment';
import {
  BomConfigRequest,
  BomConfigResponse
} from '../models/bom-config.model';

@Injectable({ providedIn: 'root' })
export class BomConfigService {

  private readonly apiUrl = `${environment.springApiUrl}/bom-configs`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<BomConfigResponse[]> {
    return this.http.get<BomConfigResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<BomConfigResponse> {
    return this.http.get<BomConfigResponse>(`${this.apiUrl}/${id}`);
  }

  create(request: BomConfigRequest): Observable<BomConfigResponse> {
    return this.http.post<BomConfigResponse>(this.apiUrl, request);
  }

  update(id: string, request: BomConfigRequest): Observable<BomConfigResponse> {
    return this.http.put<BomConfigResponse>(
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