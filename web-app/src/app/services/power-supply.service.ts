import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { PowerSupplyRequest, PowerSupplyResponse } from '../models/power-supply.model';

@Injectable({ providedIn: 'root' })
export class PowerSupplyService extends ApiBaseService {
  private readonly endpoint = `${this.javaApi}/power-supplies`;

  getAll(): Observable<PowerSupplyResponse[]> {
    return this.get<PowerSupplyResponse[]>(this.endpoint);
  }

  getById(id: string): Observable<PowerSupplyResponse> {
    return this.get<PowerSupplyResponse>(`${this.endpoint}/${id}`);
  }

  create(req: PowerSupplyRequest): Observable<PowerSupplyResponse> {
    return this.post<PowerSupplyResponse>(this.endpoint, req);
  }

  update(id: string, req: PowerSupplyRequest): Observable<PowerSupplyResponse> {
    return this.put<PowerSupplyResponse>(`${this.endpoint}/${id}`, req);
  }

  softDelete(id: string, deletedBy: string): Observable<void> {
    return this.delete<void>(`${this.endpoint}/${id}?deletedBy=${encodeURIComponent(deletedBy)}`);
  }
}