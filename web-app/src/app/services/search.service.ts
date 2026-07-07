import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiBaseService } from './api-base.service';
import { SearchRequest, SearchResponse, SearchExportRow } from '../models/search.model';

@Injectable({ providedIn: 'root' })
export class SearchService extends ApiBaseService {
  private readonly endpoint = `${this.bomExtApi}/search`;

  search(req: SearchRequest): Observable<SearchResponse> {
    return this.post<SearchResponse>(this.endpoint, req);
  }

  export(req: SearchRequest): Observable<SearchExportRow[]> {
    return this.post<SearchExportRow[]>(`${this.endpoint}/export`, req);
  }
}