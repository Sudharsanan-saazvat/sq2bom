import { Injectable }     from '@angular/core';
import { HttpClient }      from '@angular/common/http';
import { Observable }      from 'rxjs';
import { environment }     from '../../../environments/environment';
import {
  SizeRequest,
  SizeResponse
} from '../models/size.model';

@Injectable({ providedIn: 'root' })
export class SizeService {

  private readonly apiUrl = `${environment.springApiUrl}/sizes`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<SizeResponse[]> {
    return this.http.get<SizeResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<SizeResponse> {
    return this.http.get<SizeResponse>(`${this.apiUrl}/${id}`);
  }

  create(request: SizeRequest): Observable<SizeResponse> {
    return this.http.post<SizeResponse>(this.apiUrl, request);
  }

  update(id: string, request: SizeRequest): Observable<SizeResponse> {
    return this.http.put<SizeResponse>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string, deletedBy: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}?deletedBy=${deletedBy}`
    );
  }
}