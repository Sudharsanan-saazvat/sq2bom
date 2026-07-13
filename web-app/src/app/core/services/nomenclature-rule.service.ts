import { Injectable }              from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable }              from 'rxjs';
import { environment }             from '../../../environments/environment';
import {
  NomenclatureRuleRequest,
  NomenclatureRuleResponse
} from '../models/nomenclature-rule.model';

@Injectable({ providedIn: 'root' })
export class NomenclatureRuleService {

  private readonly apiUrl = `${environment.springApiUrl}/nomenclature-rules`;

  constructor(private http: HttpClient) {}

  // Spring Boot expects X-User header for audit
  private headers(username: string): HttpHeaders {
    return new HttpHeaders({ 'X-User': username });
  }

  getAll(): Observable<NomenclatureRuleResponse[]> {
    return this.http.get<NomenclatureRuleResponse[]>(this.apiUrl);
  }

  getByType(type: string): Observable<NomenclatureRuleResponse> {
    return this.http.get<NomenclatureRuleResponse>(`${this.apiUrl}/${type}`);
  }

  create(
    request: NomenclatureRuleRequest,
    username: string
  ): Observable<NomenclatureRuleResponse> {
    return this.http.post<NomenclatureRuleResponse>(
      this.apiUrl,
      request,
      { headers: this.headers(username) }
    );
  }

  update(
    id: string,
    request: NomenclatureRuleRequest,
    username: string
  ): Observable<NomenclatureRuleResponse> {
    return this.http.put<NomenclatureRuleResponse>(
      `${this.apiUrl}/${id}`,
      request,
      { headers: this.headers(username) }
    );
  }

  delete(id: string, username: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}`,
      { headers: this.headers(username) }
    );
  }
}