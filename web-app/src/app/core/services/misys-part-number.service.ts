import { Injectable }            from '@angular/core';
import { HttpClient }             from '@angular/common/http';
import { Observable }             from 'rxjs';
import { environment }            from '../../../environments/environment';
import {
  MisysPartNumberRequest,
  MisysPartNumberResponse
} from '../models/misys-part-number.model';

@Injectable({ providedIn: 'root' })
export class MisysPartNumberService {

  private readonly apiUrl = `${environment.springApiUrl}/misys-part-numbers`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<MisysPartNumberResponse[]> {
    return this.http.get<MisysPartNumberResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<MisysPartNumberResponse> {
    return this.http.get<MisysPartNumberResponse>(`${this.apiUrl}/${id}`);
  }

  create(request: MisysPartNumberRequest): Observable<MisysPartNumberResponse> {
    return this.http.post<MisysPartNumberResponse>(this.apiUrl, request);
  }

  update(
    id: string,
    request: MisysPartNumberRequest
  ): Observable<MisysPartNumberResponse> {
    return this.http.put<MisysPartNumberResponse>(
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