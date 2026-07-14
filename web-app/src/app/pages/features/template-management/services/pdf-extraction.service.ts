import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay, throwError, interval } from 'rxjs';
import { map, switchMap, takeWhile, catchError, timeout } from 'rxjs/operators';
import { DocumentStatus, PdfDocument } from '../models/pdf-document.model';
import { ExtractionResult, MappedField, ExtractionMapping } from '../models/extraction-result.model';

@Injectable({ providedIn: 'root' })
export class PdfExtractionService {
  private readonly API_BASE = 'http://localhost:8080/api/pdf';
  private readonly LATENCY = 300;

  constructor(private http: HttpClient) {}

  triggerExtraction(documentId: number): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.API_BASE}/extract/${documentId}`, {}).pipe(
      catchError(err => {
        console.error('Failed to trigger extraction', err);
        return of({ success: false, message: 'Failed to start extraction' });
      })
    );
  }

  getExtractionStatus(documentId: number): Observable<DocumentStatus> {
    return this.http.get<DocumentStatus>(`${this.API_BASE}/status/${documentId}`).pipe(
      catchError(err => {
        console.error('Failed to get extraction status', err);
        return of('FAILED' as DocumentStatus);
      })
    );
  }

  pollExtractionStatus(documentId: number, intervalMs: number = 2000): Observable<DocumentStatus> {
    return interval(intervalMs).pipe(
      switchMap(() => this.getExtractionStatus(documentId)),
      takeWhile(status => status === 'PROCESSING', true),
      catchError(error => {
        console.error('Polling error:', error);
        return of('FAILED' as DocumentStatus);
      })
    );
  }

  getExtractionResults(documentId: number): Observable<ExtractionResult | null> {
    return this.http.get<ExtractionResult>(`${this.API_BASE}/documents/${documentId}/results`).pipe(
      catchError(err => {
        console.error('Failed to get extraction results', err);
        return of(null);
      })
    );
  }

  mapExtractionToTemplate(
    documentId: number,
    templateId: string,
    templateFields: any[]
  ): Observable<ExtractionMapping> {
    return this.getExtractionResults(documentId).pipe(
      map(results => {
        if (!results) {
          throw new Error('No extraction results found');
        }

        const mappedFields: MappedField[] = templateFields.map(field => ({
          templateFieldId: field.id,
          templateFieldName: field.name,
          extractedKey: field.extractedKey || field.name,
          extractedValue: '',
          confidence: 'none',
          source: 'none',
          matchFound: false
        }));

        // Search through all pages and sections for matching keys
        for (const page of results.pages) {
          // Check extracted_fields first (flat structure)
          for (const [key, fieldData] of Object.entries(page.extracted_fields)) {
            const match = mappedFields.find(
              mf => mf.extractedKey.toLowerCase() === key.toLowerCase()
            );
            if (match) {
              match.extractedValue = fieldData.value;
              match.confidence = fieldData.confidence;
              match.source = fieldData.source;
              match.matchFound = true;
            }
          }

          // Check sections (nested structure)
          if (page.sections) {
            for (const [sectionName, section] of Object.entries(page.sections)) {
              if (section.type === 'kv_pairs' && typeof section.value === 'object') {
                for (const [key, fieldData] of Object.entries(section.value)) {
                  const match = mappedFields.find(
                    mf => mf.extractedKey.toLowerCase() === key.toLowerCase()
                  );
                  if (match && !match.matchFound) {
                    match.extractedValue = (fieldData as any).value;
                    match.confidence = (fieldData as any).confidence;
                    match.source = (fieldData as any).source;
                    match.matchFound = true;
                  }
                }
              }
            }
          }
        }

        return {
          documentId,
          templateId,
          templateName: `Template ${templateId}`,
          fields: mappedFields,
          totalPages: results.metadata.total_pages,
          extractionTimestamp: results.metadata.extraction_timestamp
        } as ExtractionMapping;
      }),
      catchError(error => {
        console.error('Mapping error:', error);
        return throwError(() => new Error('Failed to map extraction results to template'));
      })
    );
  }

  getConfidenceColor(confidence: string): string {
    const colors: Record<string, string> = {
      high: 'text-green-600',
      medium: 'text-yellow-600',
      low: 'text-orange-600',
      none: 'text-gray-400'
    };
    return colors[confidence] || 'text-gray-400';
  }

  getSourceLabel(source: string): string {
    const labels: Record<string, string> = {
      deterministic: 'Deterministic',
      ocr: 'OCR',
      llm: 'AI/LLM',
      none: 'Not Extracted'
    };
    return labels[source] || source;
  }
}