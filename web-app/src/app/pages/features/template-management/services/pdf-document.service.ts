import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay, map, catchError, throwError } from 'rxjs';
import {
  PdfDocument,
  DocumentUploadRequest,
  DocumentUploadResponse,
  DocumentStatus
} from '../models/pdf-document.model';

@Injectable({ providedIn: 'root' })
export class PdfDocumentService {
  private readonly API_BASE = 'http://localhost:8080/api/pdf';
  private readonly LATENCY = 300;

  private readonly JOB_API_BASE = 'http://localhost:8080/api/jobs';

  constructor(private http: HttpClient) {}

  uploadPdf(request: DocumentUploadRequest): Observable<DocumentUploadResponse> {
    const formData = new FormData();
    formData.append('file', request.file);
    if (request.templateId) {
      formData.append('templateId', request.templateId);
    }

    return this.http.post<DocumentUploadResponse>(`${this.API_BASE}/upload`, formData).pipe(
      catchError(err => {
        console.error('Failed to upload PDF', err);
        return throwError(() => err);
      })
    );
  }

  createJob(payload: any) {
    // Send job payload which may include documentId or file and templateId
    return this.http.post<any>(this.JOB_API_BASE, payload).pipe(
      catchError(err => {
        console.error('Failed to create job', err);
        return throwError(() => err);
      })
    );
  }

  getDocuments(templateId?: string): Observable<PdfDocument[]> {
    const params: any = {};
    if (templateId) {
      params.templateId = templateId;
    }

    return this.http.get<PdfDocument[]>(`${this.API_BASE}/documents`, {
      params: params
    }).pipe(
      catchError(err => {
        console.error('Failed to load documents', err);
        return of([]);
      })
    );
  }

  getDocument(id: number): Observable<PdfDocument | null> {
    return this.http.get<PdfDocument>(`${this.API_BASE}/documents/${id}`).pipe(
      catchError(err => {
        console.error('Failed to load document', err);
        return of(null);
      })
    );
  }

  deleteDocument(id: number): Observable<boolean> {
    return this.http.delete<void>(`${this.API_BASE}/documents/${id}`).pipe(
      map(() => true),
      catchError(err => {
        console.error('Failed to delete document', err);
        return of(false);
      })
    );
  }

  getStatusLabel(status: DocumentStatus): string {
    const labels: Record<DocumentStatus, string> = {
      PENDING: 'Pending',
      PROCESSING: 'Processing',
      COMPLETED: 'Completed',
      FAILED: 'Failed'
    };
    return labels[status] || status;
  }

  getStatusColor(status: DocumentStatus): string {
    const colors: Record<DocumentStatus, string> = {
      PENDING: 'text-yellow-600',
      PROCESSING: 'text-blue-600',
      COMPLETED: 'text-green-600',
      FAILED: 'text-red-600'
    };
    return colors[status] || '';
  }
}