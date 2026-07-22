import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environment/environment';

@Injectable({ providedIn: 'root' })
export class ApiBaseService {
  protected readonly javaApi = environment.apiUrl;
  protected readonly bomExtApi = '/bom-ext';

  constructor(protected http: HttpClient) {}

  protected getJsonHeaders(): HttpHeaders {
    return new HttpHeaders({ 'Content-Type': 'application/json' });
  }

  protected handleError<T>(operation: string) {
    return (error: HttpErrorResponse): Observable<never> => {
      const message = error.error instanceof ErrorEvent
        ? `Network: ${error.error.message}`
        : `Server: ${error.status} ${error.message}`;
      console.error(`${operation} failed:`, message);
      return throwError(() => new Error(message));
    };
  }

  protected get<T>(url: string): Observable<T> {
    return this.http.get<T>(url).pipe(catchError(this.handleError<T>('GET ' + url)));
  }

  protected post<T>(url: string, body: unknown): Observable<T> {
    return this.http.post<T>(url, body, { headers: this.getJsonHeaders() })
      .pipe(catchError(this.handleError<T>('POST ' + url)));
  }

  protected put<T>(url: string, body: unknown): Observable<T> {
    return this.http.put<T>(url, body, { headers: this.getJsonHeaders() })
      .pipe(catchError(this.handleError<T>('PUT ' + url)));
  }

  protected delete<T>(url: string): Observable<T> {
    return this.http.delete<T>(url).pipe(catchError(this.handleError<T>('DELETE ' + url)));
  }
}
