import { Injectable }       from '@angular/core';
import { HttpClient }        from '@angular/common/http';
import { Observable }        from 'rxjs';
import { environment }       from '../../../environments/environment';
import {
  SeriesRequest,
  SeriesResponse
} from '../models/series.model';

@Injectable({ providedIn: 'root' })
export class SeriesService {

  private readonly apiUrl = `${environment.springApiUrl}/series`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<SeriesResponse[]> {
    return this.http.get<SeriesResponse[]>(this.apiUrl);
  }

  create(request: SeriesRequest): Observable<SeriesResponse> {
    return this.http.post<SeriesResponse>(this.apiUrl, request);
  }

  update(id: string, request: SeriesRequest): Observable<SeriesResponse> {
    return this.http.put<SeriesResponse>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: string, deletedBy: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}?deletedBy=${deletedBy}`
    );
  }
}