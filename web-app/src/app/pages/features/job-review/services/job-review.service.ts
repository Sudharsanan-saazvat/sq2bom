import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class JobReviewService {
  private readonly API_BASE = '/api';

  constructor(private http: HttpClient) {}

  fetchExtraction(documentId: number): Observable<any> {
    return this.http.get(`${this.API_BASE}/pdf/documents/${documentId}`).pipe(
      catchError(err => {
        console.error('Failed to fetch extraction', err);
        return of(null);
      })
    );
  }

  approveExtraction(documentId: number, approvalData: any) {
    return this.http.post(`${this.API_BASE}/pdf/approve/${documentId}`, approvalData).pipe(
      catchError(err => {
        console.error('Failed to approve extraction', err);
        return of(null);
      })
    );
  }
}
