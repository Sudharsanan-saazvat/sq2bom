import { Injectable }        from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { Observable }         from 'rxjs';
import { environment }        from '../../../environments/environment';
import {
  PowerSupplyRequest,
  PowerSupplyResponse
} from '../models/power-supply.model';

@Injectable({ providedIn: 'root' })
export class PowerSupplyService {

  private readonly apiUrl = `${environment.springApiUrl}/power-supplies`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<PowerSupplyResponse[]> {
    return this.http.get<PowerSupplyResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<PowerSupplyResponse> {
    return this.http.get<PowerSupplyResponse>(`${this.apiUrl}/${id}`);
  }

  create(request: PowerSupplyRequest): Observable<PowerSupplyResponse> {
    return this.http.post<PowerSupplyResponse>(this.apiUrl, request);
  }

  update(id: string, request: PowerSupplyRequest): Observable<PowerSupplyResponse> {
    return this.http.put<PowerSupplyResponse>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string, deletedBy: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}?deletedBy=${deletedBy}`
    );
  }
}