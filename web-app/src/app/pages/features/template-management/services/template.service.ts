import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay, map, catchError, throwError } from 'rxjs';
import { DocTemplate, TemplateField } from '../models/template.model';

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly API_BASE = 'http://localhost:8080/api/templates';
  private readonly LATENCY = 300;

  constructor(private http: HttpClient) {}

  getAllTemplates(): Observable<DocTemplate[]> {
    return this.http.get<DocTemplate[]>(`${this.API_BASE}`).pipe(
      map(templates => templates || []),
      catchError(err => {
        console.error('Failed to load templates', err);
        return of([]);
      })
    );
  }

  getTemplateById(id: string): Observable<DocTemplate> {
    return this.http.get<DocTemplate>(`${this.API_BASE}/${id}`).pipe(
      catchError(err => {
        console.error('Failed to load template', err);
        return throwError(() => new Error('Template not found: ' + id));
      })
    );
  }

  createTemplate(template: Partial<DocTemplate>): Observable<DocTemplate> {
    const payload = {
      name: template.name,
      description: template.description,
      documentType: template.documentType,
      version: 1,
      isDefault: false,
      status: 'DRAFT',
      fileName: template.fileName,
      fileSizeLabel: template.fileSizeLabel,
      fileUrl: template.fileUrl,
      samplePdfId: template.samplePdfId,
      samplePdfUrl: template.samplePdfUrl,
      fieldSchemaVersion: '1.0',
      extractionConfig: template.extractionConfig,
      fields: template.fields || []
    };

    return this.http.post<DocTemplate>(`${this.API_BASE}`, payload).pipe(
      catchError(err => {
        console.error('Failed to create template', err);
        return throwError(() => err);
      })
    );
  }

  updateTemplate(id: string, updates: Partial<DocTemplate>): Observable<DocTemplate> {
    return this.http.put<DocTemplate>(`${this.API_BASE}/${id}`, updates).pipe(
      catchError(err => {
        console.error('Failed to update template', err);
        return throwError(() => err);
      })
    );
  }

  deleteTemplate(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API_BASE}/${id}`).pipe(
      catchError(err => {
        console.error('Failed to delete template', err);
        return throwError(() => err);
      })
    );
  }

  getFieldsByTemplateId(templateId: string): Observable<TemplateField[]> {
    return this.http.get<TemplateField[]>(`${this.API_BASE}/${templateId}/fields`).pipe(
      catchError(err => {
        console.error('Failed to load fields', err);
        return of([]);
      })
    );
  }

  addFieldToTemplate(templateId: string, field: Partial<TemplateField>): Observable<TemplateField> {
    return this.http.post<TemplateField>(`${this.API_BASE}/${templateId}/fields`, field).pipe(
      catchError(err => {
        console.error('Failed to add field', err);
        return throwError(() => err);
      })
    );
  }

  deleteFieldFromTemplate(templateId: string, fieldId: string): Observable<void> {
    return this.http.delete<void>(`${this.API_BASE}/${templateId}/fields/${fieldId}`).pipe(
      catchError(err => {
        console.error('Failed to delete field', err);
        return throwError(() => err);
      })
    );
  }
}
